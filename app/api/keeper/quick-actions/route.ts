import {NextResponse} from "next/server";
import {logKeeperEventBatch,completeRoutineCare,undoKeeperEvent,undoKeeperEventBatch,updateEnclosureEssentials} from "@/app/keeper/actions";
import {careTasks} from "@/lib/quick-care-plan";

// Same authenticated mutations as the existing server actions, without a server
// action RSC response. The directory refreshes once when the sheet closes.
export async function POST(request:Request) {
 const origin=request.headers.get("origin");
 const fetchSite=request.headers.get("sec-fetch-site");
 if(origin!==new URL(request.url).origin||(fetchSite&&fetchSite!=="same-origin")||!request.headers.get("content-type")?.startsWith("application/json"))
  return NextResponse.json({success:false,error:"Invalid request origin."},{status:403});
 let payload;
 try{payload=await request.json()}catch{return NextResponse.json({success:false,error:"Invalid request."},{status:400})}
 const input=payload?.input;
 if(!input||typeof input!=="object")return NextResponse.json({success:false,error:"Invalid request."},{status:400});
 const strings=(value:unknown):value is string[]=>Array.isArray(value)&&value.every(item=>typeof item==="string");
 switch(payload.operation){
  case "care":
   if(strings(input.ids)&&typeof input.kind==="string"&&typeof input.note==="string"&&careTasks.some(task=>task.kind===input.kind&&task.label===input.note))
    return NextResponse.json(await logKeeperEventBatch(input));
   break;
  case "complete":
   if(Array.isArray(input.entries))return NextResponse.json(await completeRoutineCare(input));
   break;
  case "undo":
   if(typeof input.id==="string"&&typeof input.enclosureId==="string")return NextResponse.json(await undoKeeperEvent(input));
   break;
  case "undoBatch":
   if(strings(input.eventIds))return NextResponse.json(await undoKeeperEventBatch(input));
   break;
  case "population":
   if(typeof input.id==="string"&&typeof input.quantity==="number"&&typeof input.breeding==="string")return NextResponse.json(await updateEnclosureEssentials(input));
   break;
 }
 return NextResponse.json({success:false,error:"Invalid quick action."},{status:400});
}
