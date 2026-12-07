import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {ingestMarketFeed} from "@/lib/market-feed";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(req:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||req.headers.get("authorization")!=="Bearer "+secret)return new Response("Unauthorized",{status:401});
 const endpoint=process.env.MARKET_RESEARCH_ENDPOINT,token=process.env.MARKET_RESEARCH_TOKEN;
 if(!endpoint||!token||process.env.MARKET_RESEARCH_ENABLED!=="true")return Response.json({status:"disabled",reason:"Research provider not configured"},{status:503});
 const db=getSupabaseAdmin();if(!db)return new Response("Database unavailable",{status:503});
 try{
 const url=new URL(endpoint);if(url.protocol!=="https:"||url.username||url.password||url.port)throw new Error("Invalid provider");
 const {data:sources,error}=await db.from("market_sources").select("id,name,country,currency,feed_url").eq("approved",true).order("id").limit(100);
 if(error)throw error;
 const response=await fetch(url,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({sources,mode:"weekly",maxListings:500}),redirect:"error",signal:AbortSignal.timeout(35000),cache:"no-store"});
 if(!response.ok)throw new Error("Provider failed");
 const reader=response.body?.getReader();if(!reader)throw new Error("Empty response");
 const chunks:Uint8Array[]=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1000000){await reader.cancel();throw new Error("Provider response too large")}chunks.push(value)}
 const result=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(!Array.isArray(result.batches)||result.batches.length>10)throw new Error("Invalid batches");
 let count=0;for(const batch of result.batches){if(!sources?.some(s=>s.id===batch.sourceId))throw new Error("Unapproved source");count+=await ingestMarketFeed(batch.sourceId,batch.listings)}
 return Response.json({status:"complete",listings:count});
 }catch{return Response.json({status:"failed"},{status:503})}
}
