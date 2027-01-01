"use client";
import {useEffect,useState,useTransition} from "react";
import Link from "next/link";
import {PortalShell} from "@/components/PortalShell";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {filterInbox,notificationCategory,type InboxItem,type InboxCategory,type InboxView} from "@/lib/inbox/model";
import {dismissInboxItem,readAllInboxItems,readInboxItem} from "./actions";
import {readPreviewNotes} from "./vendor/PreviewMessages";
import {threadHref} from "./vendor/thread";
import styles from "./inbox.module.css";
const categories:{id:InboxCategory;label:string}[]=[{id:"all",label:"All"},{id:"notifications",label:"Notifications"},{id:"achievements",label:"Milestones"},{id:"messages",label:"Messages"}];
const views:{id:InboxView;label:string}[]=[{id:"all",label:"All"},{id:"unread",label:"Unread"},{id:"read",label:"Read"}];
const pageSize=20;
function Trash(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg>}
function date(value:string){return new Date(value).toLocaleDateString("en-CA",{month:"short",day:"numeric",year:"numeric",timeZone:"America/Toronto"})}
export default function Inbox({items,userId,persistentDismissal,preview,initialCategory,initialView,error}:{items:InboxItem[];userId:string;persistentDismissal:boolean;preview:boolean;initialCategory:InboxCategory;initialView:InboxView;error:boolean}){
 const [category,setCategory]=useState(initialCategory),[view,setView]=useState(initialView),[limit,setLimit]=useState(pageSize);
 const [read,setRead]=useState<Set<string>>(new Set()),[hidden,setHidden]=useState<Set<string>>(new Set());
 const [previewNotes,setPreviewNotes]=useState<InboxItem[]>([]);
 const [message,setMessage]=useState(""),[pending,startTransition]=useTransition(),[expanded,setExpanded]=useState<Set<string>>(new Set());
 const storageKey="ps-inbox-dismissed-preview:"+userId;
 useEffect(()=>{
  if(!preview)return;
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||"[]");if(Array.isArray(saved))setHidden(new Set(saved.filter(x=>typeof x==="string")))}catch{}
 },[storageKey,preview,persistentDismissal]);
 useEffect(()=>{
  if(!preview)return;
  function load(){try{setPreviewNotes(readPreviewNotes(userId).map(n=>({id:"preview:"+n.id,event_key:"message:preview",title:"You · "+n.name,body:n.body,href:threadHref(n.vendor,userId),created_at:n.createdAt||"",read_at:"preview"})))}catch{setPreviewNotes([])}}
  load();window.addEventListener("ps-preview-message",load);return()=>window.removeEventListener("ps-preview-message",load);
 },[preview,userId]);
 const rows=[...previewNotes,...items].map(n=>read.has(n.id)&&!n.read_at?{...n,read_at:"read"}:n);
 const unread=filterInbox(rows,"all","unread",hidden).length;
 const visible=filterInbox(rows,category,view,hidden);
 function filter(c:InboxCategory,v:InboxView){setCategory(c);setView(v);setLimit(pageSize);setMessage("");}
 function mark(id?:string){setMessage("");startTransition(async()=>{
  try{const result=id?await readInboxItem(id):await readAllInboxItems();if(!result.ok){setMessage(result.error||"Could not update inbox.");return}
   setRead(old=>new Set([...old,...(id?[id]:items.map(n=>n.id))]));setMessage(id?"Marked as read.":"All messages marked as read.");
  }catch{setMessage("Could not update inbox. Please try again.")}
 })}
 function remove(id:string){setMessage("");startTransition(async()=>{
  try{
   if(id.startsWith("preview:")&&preview){const next=new Set([...hidden,id]);localStorage.setItem(storageKey,JSON.stringify([...next]))}
   else if(persistentDismissal){const result=await dismissInboxItem(id);if(!result.ok){setMessage(result.error||"Could not remove this message.");return}}
   else if(preview){const next=new Set([...hidden,id]);localStorage.setItem(storageKey,JSON.stringify([...next]))}
   else {setMessage("Message removal is temporarily unavailable.");return}
   setHidden(old=>new Set([...old,id]));setMessage(persistentDismissal&&!id.startsWith("preview:")?"Message removed from Inbox.":"Message hidden on this device (preview).");
  }catch{setMessage("Could not remove this message. Please try again.")}
 })}
 function toggle(id:string){setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next})}
 return <main className={styles.page}><div className={styles.wrap}>
  <Link className={styles.back} href="/account">← My Account</Link>
  <PortalShell title="Inbox" icon="note" description={unread?unread+" unread "+(unread===1?"message":"messages"):"You're all caught up"} search={null} shortcuts={null} actions={<Link className={styles.settings} href="/account?view=notifications" aria-label="Notification settings"><PodscapeLineIcon name="filter"/></Link>}/>
  <section className={styles.controls} aria-label="Inbox controls">
   <nav className={styles.categories} aria-label="Inbox categories">{categories.map(c=><button key={c.id} type="button" aria-pressed={category===c.id} onClick={()=>filter(c.id,view)}>{c.label}</button>)}</nav>
   <div className={styles.toolbar}><nav className={styles.filters} aria-label="Read status">{views.map(v=><button key={v.id} type="button" aria-pressed={view===v.id} onClick={()=>filter(category,v.id)}>{v.label}{v.id==="unread"&&unread>0?<span>{unread}</span>:null}</button>)}</nav><button className={styles.markAll} type="button" onClick={()=>mark()} disabled={pending||!unread||error}><PodscapeLineIcon name="check"/> Mark all read</button></div>
  </section>
  {message&&<p className={styles.status} role="status">{message}</p>}
  {error&&<p role="alert" className={styles.status}>Some messages are unavailable. Refresh to try again.</p>}
  <section className={styles.list} aria-label="Inbox messages">
   {visible.slice(0,limit).map(item=>{
    const kind=notificationCategory(item.event_key),open=expanded.has(item.id),long=!!item.feedback&&(item.feedback.feedback.length>200||item.feedback.fix.length>220)||!item.feedback&&item.body.length>220;
    return <article className={styles.item} key={item.id} data-unread={!item.read_at}>
     <header className={styles.itemHeader}><span className={styles.icon}><PodscapeLineIcon name={item.feedback?"check":kind==="achievements"?"trophy":kind==="messages"?"community":"note"}/></span>
     <div className={styles.itemHeading}><div className={styles.meta}><span>{!item.read_at&&<i className={styles.dot}/>} {kind==="achievements"?"Milestone":kind==="messages"?"Message":item.feedback?"Feedback":"Update"} · {item.created_at?date(item.created_at):"Preview"}</span></div>
      <h2>{item.title}</h2></div>
     </header>
     <div className={styles.content}>
      {item.feedback?<div className={styles.feedback}><div><h3>Your feedback</h3><p className={!open&&long?styles.clamp:""}>{item.feedback.feedback}</p></div><div><h3>What we fixed</h3><p className={!open&&long?styles.clamp:""}>{item.feedback.fix}</p></div></div>:<p className={!open&&long?styles.clamp:""}>{item.body}</p>}
      {long&&<button className={styles.textButton} aria-expanded={open} onClick={()=>toggle(item.id)}>{open?"Show less":"Read more"}</button>}
      <div className={styles.actions}><Link href={item.href}>{kind==="achievements"?"My Progress":kind==="messages"?"Open conversation":item.feedback?"View affected page":"View details"} <PodscapeLineIcon name="arrow-right"/></Link>{!item.read_at&&<button type="button" disabled={pending} onClick={()=>mark(item.id)}>Mark read</button>}</div>
     </div>
     <button className={styles.delete} type="button" aria-label={"Remove "+item.title+" from Inbox"} title="Remove from Inbox" disabled={pending||(!preview&&!persistentDismissal)} onClick={()=>remove(item.id)}><Trash/></button>
    </article>
   })}
   {!visible.length&&!error&&<div className={styles.empty}><PodscapeLineIcon name="note"/><strong>{view==="unread"?"All caught up":view==="read"?"No read messages":"Nothing in your Inbox"}</strong><p>{view==="unread"?"You have no unread messages here.":"New updates will appear here."}</p></div>}
   {visible.length>limit&&<button className={styles.more} onClick={()=>setLimit(n=>n+pageSize)}>Show more messages</button>}
  </section>
 </div></main>
}
