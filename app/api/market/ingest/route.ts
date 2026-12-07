import {timingSafeEqual} from "node:crypto";
import {ingestMarketFeed} from "@/lib/market-feed";
export async function POST(req:Request){
 const secret=process.env.MARKET_INGEST_SECRET;
 const provided=req.headers.get("authorization")||"";
 const expected="Bearer "+secret;
 if(!secret||provided.length!==expected.length||Buffer.byteLength(provided)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(provided),Buffer.from(expected)))return new Response("Unauthorized",{status:401});
 try{
 const reader=req.body?.getReader();if(!reader)return new Response("Missing body",{status:400});
 const chunks:Uint8Array[]=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512000){await reader.cancel();return new Response("Too large",{status:413})}chunks.push(value)}
 const body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(typeof body.sourceId!=="string")throw new Error("Invalid source");
 const count=await ingestMarketFeed(body.sourceId,body.listings);return Response.json({count});
 }catch{return Response.json({error:"Ingestion rejected"},{status:400})}
}
