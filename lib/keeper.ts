import "server-only";
import { customerSupabase } from "@/lib/customer-auth/server";

export type Enclosure = {
 id: string; speciesId: string; name: string; label: string; quantity: number;
 status: string; breeding: string; enclosureType: string; notes: string;
 acquiredOn: string | null; source: string; isPrimary: boolean; isArchived: boolean;
 createdAt: string; updatedAt: string;
};
export type KeeperEvent = { id: string; kind: string; note: string; createdAt: string; quantityChange: number | null };
export type KeeperEventPage = { events: KeeperEvent[]; page: number; pageSize: number; total: number; hasNext: boolean };

export async function keeperContext() {
 const db = await customerSupabase();
 if (!db) return { db: null, user: null };
 const { data: { user } } = await db.auth.getUser();
 return { db, user };
}
export async function listEnclosures(speciesId?:string,context?:Awaited<ReturnType<typeof keeperContext>>): Promise<Enclosure[]> {
 const { db, user } = context??await keeperContext();
 if (!db || !user) return [];
 let query=db.from("keeper_enclosures").select("*").eq("user_id",user.id);
 if(speciesId)query=query.eq("species_id",speciesId);
 const {data,error}=await query.order("is_archived",{ascending:true}).order("created_at",{ascending:true});
 if (error) throw new Error("Keeper storage is unavailable. Apply the Keeper migration to the customer database.");
 return (data || []).map(mapEnclosure);
}
export function mapEnclosure(row: Record<string, unknown>): Enclosure {
 return { id: String(row.id), speciesId: String(row.species_id), name: String(row.name),
  label: String(row.label || ""), quantity: Number(row.quantity), status: String(row.status),
  breeding: String(row.breeding), enclosureType: String(row.enclosure_type || ""),
  acquiredOn: row.acquired_on ? String(row.acquired_on) : null, source: String(row.source || ""),
  notes: String(row.notes || ""), isPrimary: Boolean(row.is_primary), isArchived: Boolean(row.is_archived),
  createdAt: String(row.created_at), updatedAt: String(row.updated_at) };
}
export async function getEnclosure(id: string): Promise<{ enclosure: Enclosure; events: KeeperEvent[] } | null> {
 const { db, user } = await keeperContext();
 if (!db || !user) return null;
 const { data } = await db.from("keeper_enclosures").select("*").eq("id", id).eq("user_id", user.id).maybeSingle();
 if (!data) return null;
 const { data: events } = await db.from("keeper_events").select("id,kind,note,quantity_change,created_at").eq("enclosure_id", id).eq("user_id", user.id).order("created_at", { ascending: false }).limit(30);
 return { enclosure: mapEnclosure(data), events: (events || []).map(row => ({ id: row.id, kind: row.kind, note: row.note, quantityChange: row.quantity_change, createdAt: row.created_at })) };
}
export async function getEnclosureEvents(id:string,page=1,pageSize=30):Promise<KeeperEventPage|null>{
 const {db,user}=await keeperContext();if(!db||!user)return null;
 const safePage=Number.isInteger(page)&&page>0?page:1;const safeSize=Math.min(Math.max(pageSize,1),50);
 const {data:owner}=await db.from("keeper_enclosures").select("id").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(!owner)return null;
 const from=(safePage-1)*safeSize;const to=from+safeSize-1;
 const {data,error,count}=await db.from("keeper_events").select("id,kind,note,quantity_change,created_at",{count:"exact"}).eq("enclosure_id",id).eq("user_id",user.id).order("created_at",{ascending:false}).range(from,to);
 if(error)throw new Error("Unable to load care history.");
 const events=(data||[]).map(row=>({id:row.id,kind:row.kind,note:row.note,quantityChange:row.quantity_change,createdAt:row.created_at}));
 const total=count||0;
 return{events,page:safePage,pageSize:safeSize,total,hasNext:from+events.length<total};
}

export type ManagerActivity={
 id:string;enclosureId:string;enclosureName:string;kind:string;note:string;createdAt:string;quantityChange:number|null;
};
/** Recent activity across the signed-in keeper's enclosures; never includes other users' records. */
export async function listManagerActivity(limit=12,context?:Awaited<ReturnType<typeof keeperContext>>):Promise<ManagerActivity[]>{
 const {db,user}=context??await keeperContext();
 if(!db||!user)return [];
 const {data,error}=await db.from("keeper_events")
  .select("id,enclosure_id,kind,note,quantity_change,created_at")
  .eq("user_id",user.id).order("created_at",{ascending:false}).limit(Math.min(30,Math.max(1,limit)));
 if(error)throw new Error("Unable to load recent keeper activity.");
 const ids=[...new Set((data||[]).map(row=>String(row.enclosure_id)))];
 if(!ids.length)return [];
 const {data:enclosures,error:enclosureError}=await db.from("keeper_enclosures")
  .select("id,name").eq("user_id",user.id).in("id",ids);
 if(enclosureError)throw new Error("Unable to resolve keeper activity.");
 const names=new Map((enclosures||[]).map(row=>[String(row.id),String(row.name)]));
 return (data||[]).filter(row=>names.has(String(row.enclosure_id))).map(row=>({
  id:String(row.id),enclosureId:String(row.enclosure_id),
  enclosureName:names.get(String(row.enclosure_id))||"Enclosure",
  kind:String(row.kind),note:String(row.note||""),
  createdAt:String(row.created_at),quantityChange:row.quantity_change===null?null:Number(row.quantity_change)
 }));
}

/** Most recent saved timestamp for each Quick Care action in each owned enclosure. */
export async function listQuickCareDates(enclosureIds:string[]):Promise<Record<string,Record<string,string>>>{
 const {db,user}=await keeperContext();if(!db||!user||!enclosureIds.length)return{};
 const {data,error}=await db.from("keeper_events").select("enclosure_id,note,created_at")
  .eq("user_id",user.id).in("enclosure_id",enclosureIds).in("note",["Misted","Fed","Spot cleaned","Leaf litter added"])
  .order("created_at",{ascending:false}).limit(2000);
 if(error)throw new Error("Unable to load latest care dates.");
 const result:Record<string,Record<string,string>>={};
 for(const event of data||[]){
  const id=String(event.enclosure_id),note=String(event.note);
  if(!result[id])result[id]={};
  if(!result[id][note])result[id][note]=String(event.created_at);
 }
 return result;
}

/** Lightweight recent care preview for the unified enclosure workspace. */
export async function listQuickCareActivity(enclosureIds:string[]):Promise<Record<string,KeeperEvent[]>>{
 const {db,user}=await keeperContext();if(!db||!user||!enclosureIds.length)return{};
 const allowed=new Set(enclosureIds);
 const {data,error}=await db.from("keeper_events").select("id,enclosure_id,kind,note,quantity_change,created_at")
  .eq("user_id",user.id).order("created_at",{ascending:false}).limit(300);
 if(error)throw new Error("Unable to load recent care activity.");
 const grouped:Record<string,KeeperEvent[]>={};
 for(const row of data||[]){
  const id=String(row.enclosure_id);
  if(!allowed.has(id))continue;
  if(!grouped[id])grouped[id]=[];
  if(grouped[id].length>=3)continue;
  grouped[id].push({id:String(row.id),kind:String(row.kind),note:String(row.note||""),createdAt:String(row.created_at),quantityChange:row.quantity_change===null?null:Number(row.quantity_change)});
 }
 return grouped;
}

/** One latest care/inspection event per active, owned bin; never the truncated activity feed. */
export async function listCareSessionDates(context?:Awaited<ReturnType<typeof keeperContext>>):Promise<Record<string,string|null>>{
 const {db,user}=context??await keeperContext();if(!db||!user)return{};
 const {data,error}=await db.from("keeper_enclosures").select("id,keeper_events(created_at)")
  .eq("user_id",user.id).eq("is_archived",false).eq("keeper_events.user_id",user.id)
  .or('kind.in.(maintenance,feeding),and(kind.eq.observation,note.eq."Inspected · No care")',{referencedTable:"keeper_events"})
  .order("created_at",{ascending:false,referencedTable:"keeper_events"}).limit(1,{referencedTable:"keeper_events"});
 if(error)throw new Error("Unable to load most recent care.");
 return Object.fromEntries((data||[]).map(row=>[String(row.id),row.keeper_events?.[0]?.created_at??null]));
}
