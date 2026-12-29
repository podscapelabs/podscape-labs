"use client";
import {useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {readPreviewNotes} from "./PreviewMessages";
import {sendVendorMessage} from "./actions";
export function Composer({vendor,keeper,user,name,preview}:{vendor:string;keeper:string;user:string;name:string;preview:boolean}){
 const [body,setBody]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const lock=useRef(false),request=useRef("");const router=useRouter();
 return <form onSubmit={async e=>{
  e.preventDefault();if(lock.current||!body.trim())return;
  lock.current=true;setBusy(true);request.current||=crypto.randomUUID();
  try{
   if(preview){const notes=readPreviewNotes(user);notes.unshift({id:request.current,vendor,name,body:body.trim(),createdAt:new Date().toISOString()});localStorage.setItem("ps-vendor-preview:"+user,JSON.stringify(notes.slice(0,100)));window.dispatchEvent(new Event("ps-preview-message"))}
   else{const error=await sendVendorMessage(vendor,keeper,body,request.current);if(error){setNotice(error);return}}
   request.current="";setBody("");setNotice(preview?"Saved to your preview inbox on this device.":"Message sent.");router.refresh();
  }catch{setNotice("Could not save the message. Try again.")}finally{lock.current=false;setBusy(false)}
 }}>
 <label>Message<textarea maxLength={1500} required disabled={busy} value={body} onChange={e=>{request.current="";setBody(e.target.value)}}/></label>
 {preview&&<p>Preview messages stay in this browser. The vendor won’t receive them.</p>}
 <button disabled={busy||!body.trim()}>{busy?"Saving…":preview?"Save preview message":"Send message"}</button><p role="status">{notice}</p></form>;
}
