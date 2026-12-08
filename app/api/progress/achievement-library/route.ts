import {NextRequest,NextResponse} from "next/server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {legacyLibraryRows} from "@/lib/achievement-engine/legacy-library";
import {mergeLibraryPages,type LibraryFilter} from "@/lib/achievement-engine/library-query";
import {dynamicLibraryRows,type DynamicLibraryRow} from "@/lib/achievement-engine/dynamic-library";
import {familyCategories,libraryCategories,libraryPageSize,type LibraryCategory} from "@/lib/achievement-engine/library";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const db=await customerSupabase();
 if(!db)return NextResponse.json({error:"Authentication required"},{status:401});
 const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"Authentication required"},{status:401});
 const p=request.nextUrl.searchParams,category=p.get("category"),status=p.get("status"),rarity=p.get("rarity");
 if(category&&!libraryCategories.includes(category as LibraryCategory))return NextResponse.json({error:"Invalid category"},{status:400});
 if(status&&!["all","earned","locked"].includes(status))return NextResponse.json({error:"Invalid status"},{status:400});
 if(rarity&&!["common","uncommon","rare","epic","legendary","mythic"].includes(rarity))return NextResponse.json({error:"Invalid rarity"},{status:400});
 const filter:LibraryFilter={query:(p.get("q")??"").slice(0,160),category:category as LibraryCategory||undefined,status:(status??"all") as LibraryFilter["status"],rarity:rarity||undefined,after:(p.get("after")??"").slice(0,512),limit:libraryPageSize(Number(p.get("limit")??24))};
 const [unlocks,rules,records]=await Promise.all([db.from("member_achievements").select("achievement_key,unlocked_at").eq("user_id",user.id),db.from("achievement_reward_rules").select("achievement_key,exp"),getSpeciesRecords()]);
 if(unlocks.error)return NextResponse.json({error:"Achievement history unavailable"},{status:503});
 const earned=new Map<string,string>((unlocks.data??[]).map(r=>[r.achievement_key,r.unlocked_at]));
 const rewards=new Map<string,number>((rules.data??[]).map(r=>[r.achievement_key,Number(r.exp)]));
 const catalog=collectionAchievementCatalog(records,new Set(earned.keys()));
 const admin=getSupabaseAdmin();
 const rarities=new Map<string,{rarity:string;percentage:number}>();
 if(admin){const keys=[...new Set(catalog.map(a=>a.key).concat([...earned.keys()]))];for(let i=0;i<keys.length;i+=100){const result=await admin.from("universal_achievement_rarity").select("achievement_key,rarity,percentage").in("achievement_key",keys.slice(i,i+100));for(const r of result.data??[])rarities.set(r.achievement_key,{rarity:r.rarity,percentage:Number(r.percentage)});}}
 const family=p.get("family"),subject=p.get("subject");
 const rows=family?[]:legacyLibraryRows(catalog,earned,rewards,rarities,filter);
 const labels=new Map<string,string>(records.map(r=>[r.id,r.commonName+" ("+r.scientificName+")"+(r.morph?" · "+r.morph:"")]));
 const families=Object.keys(familyCategories).filter(k=>(!family||k===family)&&(!filter.category||familyCategories[k]===filter.category));
 const dynamicRows:ReturnType<typeof dynamicLibraryRows>=[];
 let dynamicIncluded=families.length===0;
 if(admin&&families.length){
  // Database search narrows candidates before display formatting.
  let cursor=filter.after??"";
  const target=(filter.limit??24)+1;
  for(let batchNumber=0;dynamicRows.length<target&&batchNumber<5;batchNumber++){
   const result=await admin.rpc("query_dynamic_achievement_library_search",{p_query:(filter.query??"").normalize("NFKC").toLowerCase(),p_user_id:user.id,p_families:families,p_subjects:subject?[subject]:null,p_status:filter.status??"all",p_rarity:filter.rarity??null,p_after:cursor,p_limit:101});
   if(result.error){console.error("Dynamic library unavailable",result.error.code);dynamicIncluded=false;break;}
   dynamicIncluded=true;
   const batch=(result.data??[]) as DynamicLibraryRow[];
   dynamicRows.push(...dynamicLibraryRows(batch,labels,filter));
   if(batch.length<101)break;
   const next=batch[batch.length-1].achievement_key;
   if(next<=cursor)break;
   cursor=next;
   if(batchNumber===4&&dynamicRows.length<target)dynamicIncluded=false;
  }
 }
 const page=mergeLibraryPages(rows,dynamicRows,filter);
 if(admin&&page.entries.some(a=>a.family)){
  const metrics=await admin.rpc("read_achievement_progress",{p_user_id:user.id});
  if(!metrics.error){
   const values=new Map<string,number>((metrics.data||[]).map((m:{family_key:string;subject_id:string;observed:number|string})=>[JSON.stringify([m.family_key,m.subject_id]),Number(m.observed)]));
   for(const a of page.entries){
    if(!a.family||!a.subjectId)continue;
    const value=values.get(JSON.stringify([a.family,a.subjectId]));
    const target=Number(a.key.split(":").at(-1));
    if(value!==undefined&&Number.isFinite(value)&&value>=0&&Number.isSafeInteger(target)&&target>0)a.progress={value,target,unit:["species_longevity","species_breeding","care_days"].includes(a.family)?"days":a.family==="active_colony_count"?"colonies":a.family==="active_species_diversity"?"species":"individuals"};
   }
  }
 }
 return NextResponse.json({...page,dynamicIncluded},{headers:{"Cache-Control":"private, no-store"}});
}
