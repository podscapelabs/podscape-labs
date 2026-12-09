import {NextRequest,NextResponse} from "next/server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {familyCategories,libraryCategories,type LibraryCategory} from "@/lib/achievement-engine/library";
import {milestoneTitle} from "@/lib/achievement-engine/names";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const db=await customerSupabase();
 if(!db)return NextResponse.json({error:"Authentication required"},{status:401});
 const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"Authentication required"},{status:401});
 const admin=getSupabaseAdmin();
 if(!admin)return NextResponse.json({error:"Mastery library unavailable"},{status:503});
 const p=request.nextUrl.searchParams,category=p.get("category");
 if(category&&!libraryCategories.includes(category as LibraryCategory))return NextResponse.json({error:"Invalid category"},{status:400});
 const families=Object.keys(familyCategories).filter(k=>!category||familyCategories[k]===category);
 const records=await getSpeciesRecords();
 const query=(p.get("q")??"").slice(0,100).normalize("NFKC").toLowerCase().trim();
 if(p.get("mode")==="species"){
  const offset=Math.max(0,Math.min(100000,Math.floor(Number(p.get("offset"))||0)));
  const matches=records.filter(r=>r.status==="published"&&!r.archivedAt&&r.kind!=="photo-test"&&[r.commonName,r.scientificName,r.morph].filter(Boolean).join(" ").normalize("NFKC").toLowerCase().includes(query)).sort((a,b)=>a.commonName.localeCompare(b.commonName)||a.id.localeCompare(b.id));
  return NextResponse.json({species:matches.slice(offset,offset+24).map(r=>({id:r.id,name:r.commonName,scientificName:r.scientificName,morph:r.morph,image:r.image})),nextOffset:offset+24<matches.length?offset+24:null},{headers:{"Cache-Control":"private, no-store"}});
 }
 const selectedSpecies=p.get("speciesId");
 if(selectedSpecies&&!records.some(r=>r.id===selectedSpecies&&r.status==="published"&&!r.archivedAt&&r.kind!=="photo-test"))return NextResponse.json({error:"Species not found"},{status:404});
 const subjects=selectedSpecies?[selectedSpecies]:query?records.filter(r=>r.status==="published"&&!r.archivedAt&&r.kind!=="photo-test"&&[r.commonName,r.scientificName,r.morph].filter(Boolean).join(" ").normalize("NFKC").toLowerCase().includes(query)).map(r=>r.id):null;
 const result=await admin.rpc("search_achievement_mastery_families",{p_user_id:user.id,p_families:families,p_after_family:(p.get("family")??"").slice(0,128),p_after_subject:(p.get("subject")??"").slice(0,512),p_limit:25,p_subjects:subjects});
 if(result.error)return NextResponse.json({error:"Mastery library unavailable"},{status:503});
 const labels=new Map(records.map(r=>[r.id,[r.commonName,"("+r.scientificName+")",r.morph?"· "+r.morph:""].filter(Boolean).join(" ")]));
 const artwork=new Map(records.filter(r=>r.status==="published"&&!r.archivedAt&&r.kind!=="photo-test").map(r=>[r.id,r.image]));
 const rows=(result.data??[]) as {family_key:string;subject_id:string;total_tiers:number|string;earned_tiers:number|string;next_threshold:number|string|null}[];
 const entries=rows.slice(0,24).map(r=>({family:r.family_key,subjectId:r.subject_id,image:artwork.get(r.subject_id)||null,category:familyCategories[r.family_key],title:milestoneTitle({key:"",family:r.family_key,subjectId:r.subject_id,threshold:1,version:1,exp:0,evidence:"keeper-reported"},labels.get(r.subject_id)??"Retired species ("+r.subject_id+")").split(" · ").slice(0,-1).join(" · "),total:Number(r.total_tiers),earned:Number(r.earned_tiers),nextThreshold:r.next_threshold==null?null:Number(r.next_threshold)}));
 const last=entries[entries.length-1];
 return NextResponse.json({entries,nextCursor:rows.length>24&&last?{family:last.family,subject:last.subjectId}:null},{headers:{"Cache-Control":"private, no-store"}});
}
