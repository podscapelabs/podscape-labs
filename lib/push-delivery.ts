import "server-only";
import {createPrivateKey,sign} from "node:crypto";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export function pushConfigured(){return process.env.PODSCAPE_PUSH_ENABLED==="true"&&Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY&&process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT)}
export async function sendInboxPush(userId:string){
 if(!pushConfigured())throw Error("Push delivery is not configured");
 const db=getSupabaseAdmin();if(!db)throw Error("Unavailable");
 const {data,error}=await db.from("member_push_subscriptions").select("endpoint").eq("user_id",userId).limit(20);
 if(error)throw Error("Could not load devices");
 const pub=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,raw=Buffer.from(pub,"base64url");
 if(raw.length!==65||raw[0]!==4)throw Error("Invalid public key");
 const key=createPrivateKey({format:"jwk",key:{kty:"EC",crv:"P-256",x:raw.subarray(1,33).toString("base64url"),y:raw.subarray(33).toString("base64url"),d:process.env.VAPID_PRIVATE_KEY!}});
 let accepted=0;
 for(const {endpoint} of data||[]){
 try{
 const url=new URL(endpoint);
 if(url.protocol!=="https:"||url.username||url.password||url.port||!["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].some(h=>url.hostname===h||url.hostname.endsWith("."+h)))continue;
 const encode=(v:object)=>Buffer.from(JSON.stringify(v)).toString("base64url");
 const unsigned=encode({typ:"JWT",alg:"ES256"})+"."+encode({aud:url.origin,exp:Math.floor(Date.now()/1000)+3600,sub:process.env.VAPID_SUBJECT});
 const jwt=unsigned+"."+sign("sha256",Buffer.from(unsigned),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");
 const res=await fetch(url,{method:"POST",headers:{Authorization:"vapid t="+jwt+", k="+pub,TTL:"60",Urgency:"normal"},redirect:"error",signal:AbortSignal.timeout(5000)});
 if(res.ok)accepted++;else if(res.status===404||res.status===410)await db.from("member_push_subscriptions").delete().eq("endpoint",endpoint).eq("user_id",userId);
 }catch{ /* One failed device must not block the others. */ }
 }
 return {accepted,devices:data?.length||0};
}
