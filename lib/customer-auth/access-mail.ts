import "server-only";

export async function sendAccessMail(to:string,subject:string,body:string,idempotencyKey?:string):Promise<boolean>{
 const key=process.env.RESEND_API_KEY,from=process.env.EARLY_ACCESS_FROM;
 if(!key||!from)return false;
 try{
 const headers:Record<string,string>={Authorization:"Bearer "+key,"Content-Type":"application/json"};
 if(idempotencyKey)headers["Idempotency-Key"]=idempotencyKey;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers,body:JSON.stringify({from,to:[to],subject,text:body+"\n\nPodScape Labs\nYour hobby. Your space."}),signal:AbortSignal.timeout(10000)});
 return response.ok;
 }catch{return false;}
}
