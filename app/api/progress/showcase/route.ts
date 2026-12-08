import {NextRequest,NextResponse} from "next/server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export const dynamic="force-dynamic";
export async function GET(){
 const db=await customerSupabase(),admin=getSupabaseAdmin();
 const user=db?(await db.auth.getUser()).data.user:null;
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 if(!admin)return NextResponse.json({error:"Unavailable"},{status:503});
 const result=await admin.from("member_achievement_showcase").select("badge_keys").eq("user_id",user.id).maybeSingle();
 if(result.error)return NextResponse.json({error:"Unavailable"},{status:503});
 return NextResponse.json({keys:result.data?.badge_keys??null},{headers:{"Cache-Control":"private, no-store"}});
}
export async function PUT(request:NextRequest){
 const db=await customerSupabase(),admin=getSupabaseAdmin();
 const user=db?(await db.auth.getUser()).data.user:null;
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 if(!admin)return NextResponse.json({error:"Unavailable"},{status:503});
 const body=await request.json().catch(()=>null),keys=body?.keys;
 if(!Array.isArray(keys)||keys.length>3||keys.some(k=>typeof k!=="string"||!k||k.length>512)||new Set(keys).size!==keys.length)return NextResponse.json({error:"Invalid badges"},{status:400});
 if(keys.length){
 const [legacy,dynamic]=await Promise.all([admin.from("member_achievements").select("achievement_key").eq("user_id",user.id).in("achievement_key",[...keys,"field_observer"]),admin.from("dynamic_achievement_unlocks").select("achievement_key").eq("user_id",user.id).in("achievement_key",keys)]);
 if(legacy.error||dynamic.error)return NextResponse.json({error:"Unable to verify badges"},{status:503});
 const earned=new Set([...(legacy.data||[]),...(dynamic.data||[])].map(a=>a.achievement_key));
 if(earned.has("field_observer"))earned.add("ledger_five_species");
 if(keys.some(k=>!earned.has(k)))return NextResponse.json({error:"Only earned badges may be selected"},{status:400});
 }
 const result=await admin.from("member_achievement_showcase").upsert({user_id:user.id,badge_keys:keys,updated_at:new Date().toISOString()});
 return NextResponse.json(result.error?{error:"Unable to save"}:{keys},{status:result.error?503:200});
}
