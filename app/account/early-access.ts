"use server";
import {sendAccessMail} from "@/lib/customer-auth/access-mail";
import {createHash} from "node:crypto";
type State={error:string;message:string};
export async function requestEarlyAccess(_prev:State,form:FormData):Promise<State>{
 const name=String(form.get("name")||"").trim(),email=String(form.get("email")||"").trim().toLowerCase(),message=String(form.get("message")||"").trim();
 const success={error:"",message:"Request received. The PodScape team will review your application."};
 if(form.get("website"))return success;
 if(!name||name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||message.length>1000)return {error:"Please check your name, email and message.",message:""};
 const key=process.env.RESEND_API_KEY,from=process.env.EARLY_ACCESS_FROM,to=process.env.EARLY_ACCESS_TO;
 if(!key||!from||!to)return {error:"Early access requests are temporarily unavailable. Please try again later.",message:""};
 const id=createHash("sha256").update(email).digest("hex");
 try{
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"early-access/"+id},body:JSON.stringify({from,to:[to],reply_to:email,subject:"PodScape Early Access request",text:"Name: "+name+"\nEmail: "+email+"\n\n"+message}),signal:AbortSignal.timeout(10000)});
 if(response.ok){
 await sendAccessMail(email,"We received your PodScape Early Access request","Thanks for your interest in PodScape! Your request is awaiting review. We will email you when your access is approved.","early-access-confirmation/"+id);
 return success;
 }
 }catch{}
 return {error:"Unable to send your request. Please try again later.",message:""};
}
