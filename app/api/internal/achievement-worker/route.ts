import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {publishAchievementRegistry} from "@/lib/achievement-engine/publish-registry";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(req:NextRequest){
 const secret=process.env.CRON_SECRET;
 const actual=Buffer.from(req.headers.get("authorization")??"");
 const expected=Buffer.from("Bearer "+(secret??""));
 if(!secret||actual.length!==expected.length||!timingSafeEqual(actual,expected))return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=getSupabaseAdmin();if(!db)return NextResponse.json({error:"Unavailable"},{status:503});
 try{
 const task=req.nextUrl.searchParams.get("task")??"queue";
 if(task==="registry"){
 const records=await getSpeciesRecords();
 const result=await publishAchievementRegistry(records.filter(r=>r.status==='published'&&!r.archivedAt&&r.kind==='species'),{insertMissing:async rows=>{const {error}=await db.from("dynamic_achievement_definitions").upsert(rows,{onConflict:"achievement_key",ignoreDuplicates:true});if(error)throw error},refreshSearch:async rows=>{const {error}=await db.rpc("refresh_achievement_search_metadata",{p_rows:rows});if(error)throw error}});
 if(process.env.ACHIEVEMENT_REWARDS_ENABLED==="true"){
 const {data,error}=await db.rpc("activate_supported_achievement_families");if(error)throw error;
 return NextResponse.json({...result,activated:data});
 }
 return NextResponse.json({...result,activation:"staged"});
 }
 if(task!=="queue")return NextResponse.json({error:"Unknown task"},{status:400});
 if(process.env.ACHIEVEMENT_REWARDS_ENABLED!=="true")return NextResponse.json({processed:0,activation:"staged"});
 const due=await db.rpc("enqueue_due_mastery_accounts");
 if(due.error&&due.error.code!=="PGRST202")throw due.error;
 let processed=0;const deadline=Date.now()+40000;
 while(processed<50&&Date.now()<deadline){const {data,error}=await db.rpc("process_dynamic_achievement_queue_item");if(error)throw error;if(!data)break;processed++}
 return NextResponse.json({processed});
 }catch(e){console.error("Achievement worker failed",e);return NextResponse.json({error:"Maintenance failed"},{status:503})}
}
