"use client";
import {useState,useEffect} from "react";
export function PushNotificationSettings({publicKey,enabled}:{publicKey:string;enabled:boolean}){
 const [message,setMessage]=useState("");const [active,setActive]=useState(false);const [busy,setBusy]=useState(false);
 useEffect(()=>{if("serviceWorker" in navigator)navigator.serviceWorker.getRegistration("/").then(r=>r?.pushManager.getSubscription()).then(s=>setActive(Boolean(s))).catch(()=>{})},[]);
 async function change(){setBusy(true);setMessage("");try{
 if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))throw Error("Install PodScape on your Home Screen or use a supported browser.");
 if(!active&&enabled&&await Notification.requestPermission()!=="granted")throw Error("Notifications were not permitted.");
 const reg=await navigator.serviceWorker.register("/podscape-push.js",{scope:"/"});
 const ready=await navigator.serviceWorker.ready;const existing=await ready.pushManager.getSubscription();
 if(active&&existing){const res=await fetch("/api/notifications/subscription",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:existing.endpoint,remove:true})});if(!res.ok)throw Error("Could not remove device. Try again.");await existing.unsubscribe();setActive(false);return}
 if(!enabled||!publicKey)throw Error("Phone delivery is not available yet.");
 
 const key=Uint8Array.from(atob(publicKey.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(publicKey.length/4)*4,"=")),c=>c.charCodeAt(0));
 const sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 const res=await fetch("/api/notifications/subscription",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(sub.toJSON())});
 if(!res.ok){if(!existing)await sub.unsubscribe();throw Error("Could not save device. Try again.")}setActive(true);
 }catch(e){setMessage(e instanceof Error?e.message:"Could not update notifications.")}finally{setBusy(false)}}
 return <section><h2>Phone notifications</h2><p>{enabled?"Choose whether this device receives personal updates.":"Phone delivery is coming soon. Your inbox works independently."}</p><button type="button" data-ps-action="secondary" disabled={busy||(!enabled&&!active)} onClick={change}>{active?"Disable on this device":"Enable on this device"}</button>{enabled&&active&&<button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{const r=await fetch("/api/notifications/test",{method:"POST"});const v=await r.json();setMessage(r.ok?String(v.accepted)+" of "+String(v.devices)+" devices accepted by push providers. Check your phone.":v.error||"Test failed.")}catch{setMessage("Test failed.")}finally{setBusy(false)}}}>Send test notification</button>}{message&&<p role="status">{message}</p>}</section>
}
