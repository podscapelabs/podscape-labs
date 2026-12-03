import "server-only";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
type Db=NonNullable<ReturnType<typeof getSupabaseAdmin>>;
type Bin={id:string;user_id:string;species_id:string;quantity:number};
type Species={id:string;record:{kind?:string;organismGroup?:string}|null};
export type KeeperAnalytics={activeBins:number;keepers:number;speciesRepresented:number;population:number;isopods:number|null;springtails:number|null;unclassified:number|null;averagePerBin:number|null;ownerBins:number|null;ownerPopulation:number|null};
const pageSize=500,maxPages=100;
/** Never return truncated totals. Stable order and count checks guard against incomplete pages. */
async function activeBins(db:Db):Promise<Bin[]|null>{
 const rows:Bin[]=[];let expected:number|null=null;
 for(let page=0;page<maxPages;page++){
  const {data,error,count}=await db.from("keeper_enclosures").select("id,user_id,species_id,quantity",{count:"exact"}).eq("is_archived",false).order("id",{ascending:true}).range(page*pageSize,(page+1)*pageSize-1);
  if(error||!data||count===null||(expected!==null&&expected!==count))return null;
  expected=count;rows.push(...data);
  if(rows.length>=expected)return rows.length===expected&&new Set(rows.map(row=>row.id)).size===expected?rows:null;
  if(data.length!==pageSize)return null;
 }
 return null;
}
async function speciesRecords(db:Db):Promise<Species[]|null>{
 const rows:Species[]=[];let expected:number|null=null;
 for(let page=0;page<maxPages;page++){
  const {data,error,count}=await db.from("species_records").select("id,record",{count:"exact"}).order("id",{ascending:true}).range(page*pageSize,(page+1)*pageSize-1);
  if(error||!data||count===null||(expected!==null&&expected!==count))return null;
  expected=count;rows.push(...data as Species[]);
  if(rows.length>=expected)return rows.length===expected&&new Set(rows.map(row=>row.id)).size===expected?rows:null;
  if(data.length!==pageSize)return null;
 }
 return null;
}
export async function getKeeperAnalytics(db:Db):Promise<{bins:Bin[]|null;summary:KeeperAnalytics|null}>{
 const [bins,species]=await Promise.all([activeBins(db),speciesRecords(db)]);
 if(!bins||bins.some(bin=>!Number.isSafeInteger(bin.quantity)||bin.quantity<0))return {bins:null,summary:null};
 const groups=new Map((species||[]).map(row=>[row.id,row.record]));
 let population=0,isopods=0,springtails=0,unclassified=0;
 for(const bin of bins){
  population+=bin.quantity;const record=groups.get(bin.species_id);
  if(record?.kind!=="species")unclassified+=bin.quantity;else if(record.organismGroup==="springtail")springtails+=bin.quantity;else isopods+=bin.quantity;
 }
 return {bins,summary:{activeBins:bins.length,keepers:new Set(bins.map(bin=>bin.user_id)).size,speciesRepresented:new Set(bins.map(bin=>bin.species_id)).size,population,isopods:species?isopods:null,springtails:species?springtails:null,unclassified:species?unclassified:null,averagePerBin:bins.length?population/bins.length:null,ownerBins:null,ownerPopulation:null}};
}
