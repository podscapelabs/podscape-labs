import {customerSupabase,customerAuthSiteUrl} from "@/lib/customer-auth/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {pushConfigured} from "@/lib/push-delivery";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export async function POST(req:Request){
 const origin=customerAuthSiteUrl();if(!origin||req.headers.get("origin")!==origin)return Response.json({error:"Invalid origin"},{status:403});
 const db=await customerSupabase();const user=db?(await db.auth.getUser()).data.user:null;
 if(!user)return Response.json({error:"Sign in required"},{status:401});
 const admin=getSupabaseAdmin();if(!admin)return Response.json({error:"Unavailable"},{status:503});
 if(Number(req.headers.get("content-length")||0)>8192)return Response.json({error:"Too large"},{status:413});
 const body=await req.json().catch(()=>null);if(!body||typeof body.endpoint!=="string"||body.endpoint.length>2048)return Response.json({error:"Invalid subscription"},{status:400});
 if(body.remove===true){const {error}=await admin.from("member_push_subscriptions").delete().eq("endpoint",body.endpoint).eq("user_id",user.id);return Response.json({ok:!error},{status:error?503:200})}
 if(!pushConfigured()||!await isAdminAuthenticated())return Response.json({error:"Phone delivery is not enabled yet"},{status:503});
 let url:URL;try{url=new URL(body.endpoint)}catch{return Response.json({error:"Invalid endpoint"},{status:400})}
 if(url.protocol!=="https:"||url.username||url.password||url.port||!["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].some(h=>url.hostname===h||url.hostname.endsWith("."+h)))return Response.json({error:"Unsupported push provider"},{status:400});
 if(typeof body.keys?.p256dh!=="string"||! /^[A-Za-z0-9_-]{87}$/.test(body.keys.p256dh)||typeof body.keys?.auth!=="string"||! /^[A-Za-z0-9_-]{22}$/.test(body.keys.auth))return Response.json({error:"Invalid keys"},{status:400});
 const {error}=await admin.from("member_push_subscriptions").upsert({endpoint:body.endpoint,user_id:user.id,p256dh:body.keys.p256dh,auth_secret:body.keys.auth});
 return Response.json({ok:!error},{status:error?503:200});
}
