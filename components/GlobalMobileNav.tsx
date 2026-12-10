"use client";
import {useEffect,useTransition,useState} from "react";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {isStandaloneAccessRoute} from "@/lib/interface-route-policy";
import {usePathname,useRouter,useSearchParams} from "next/navigation";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {choiceById,availableNavigationChoices,navigationGroups,moveNavigationSlot,swapNavigationSlot} from "./navigation-customization";
import {useNavigationPreferences} from "./useNavigationPreferences";
import {useShortcutEditor} from "./useShortcutEditor";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import styles from "./KeeperMobileNav.module.css";

export function GlobalMobileNav({isOwner=false,userId=null}:{isOwner?:boolean;userId?:string|null}){
  const pathname=usePathname();
  const searchParams=useSearchParams();
  const router=useRouter();
  const {ids,change,reset,ready}=useNavigationPreferences("bottom",isOwner,userId);
  const {editing,selected,setSelected,handlers,done}=useShortcutEditor(ids,change);
  const excluded=isStandaloneAccessRoute(pathname);
  const [pending,startTransition]=useTransition();
  const [destination,setDestination]=useState<string|null>(null);
  const [slow,setSlow]=useState(false);
  useEffect(()=>{if(!pending){setDestination(null);setSlow(false);return}const timer=window.setTimeout(()=>setSlow(true),450);return ()=>window.clearTimeout(timer)},[pending]);
  useEffect(()=>{if(!pending||!destination||editing)return;const initial=window.location.pathname+window.location.search;const timer=window.setTimeout(()=>{if(window.location.pathname+window.location.search===initial&&navigator.onLine&&canLeaveInlineWorkflow())window.location.assign(destination)},8000);return()=>window.clearTimeout(timer)},[pending,destination,pathname,searchParams,editing]);
  useEffect(()=>{
    if(excluded||!ready||editing||pending)return;
    const timers=[...new Set(ids.map(id=>choiceById.get(id)?.href).filter((href):href is string=>Boolean(href)&&href!==pathname))].sort((a,b)=>Number(b==="/app")-Number(a==="/app")).map((href,index)=>window.setTimeout(()=>{if(document.visibilityState==="visible"&&navigator.onLine)router.prefetch(href)},400+index*900));
    return ()=>timers.forEach(timer=>window.clearTimeout(timer));
  },[ids,pathname,router,excluded,ready,editing,pending]);
  if(excluded||!ready)return null;
  const accessibleChoices=availableNavigationChoices(isOwner);
  const items=ids.map(id=>choiceById.get(id)).filter((x):x is NonNullable<typeof x>=>Boolean(x));
  const selectedItem=items[selected]||items[0];
  const activeFor=(href:string)=>{
    const [path,query]=href.split("?");
    if(path==="/keeper/collection"&&!query)return (pathname==="/keeper"||pathname.startsWith("/keeper/"))&&!items.some(other=>other.href!==href&&other.href.split("?")[0]===pathname&&other.href.includes("?")&&Array.from(new URLSearchParams(other.href.split("?")[1])).every(([key,value])=>searchParams.get(key)===value))&&!items.some(other=>other.href!==href&&other.href===pathname);
    if(path==="/keeper"){
      if(query){return pathname==="/keeper"&&Array.from(new URLSearchParams(query)).every(([key,value])=>searchParams.get(key)===value);}
      return (pathname==="/keeper"&&searchParams.get("view")!=="colonies")||(pathname.startsWith("/keeper/")&&pathname!=="/keeper/collection");
    }
    if(query)return pathname===path&&Array.from(new URLSearchParams(query)).every(([key,value])=>searchParams.get(key)===value);
    return path==="/app"||path==="/menu"||path==="/account/owner-tools"||path==="/account"?pathname===path:pathname===path||pathname.startsWith(path+"/");
  };
  return <>
    {pending&&slow&&<div className="ps-navigation-progress" role="status" aria-label="Opening portal"/>}
    {editing&&<div className={styles.editor} role="region" aria-label="Customize bottom navigation">
      <div className={styles.editorHeading}>
        <div><strong>Arrange your toolbar</strong><small>Drag icons, or use the move buttons below. Tap an icon to replace it.</small></div>
        <button type="button" onClick={done}>Done</button>
      </div>
      <label className={styles.replace}>Replace {selectedItem?.label||"shortcut"}
        <select value={selectedItem?.id||""} onChange={event=>change(swapNavigationSlot(ids,selected,event.target.value))}>
          {navigationGroups.filter(group=>accessibleChoices.some(item=>item.group===group)).map(group=><optgroup label={group} key={group}>{accessibleChoices.filter(item=>item.group===group).map(item=><option value={item.id} key={item.id}>{item.label}{item.planned?" (coming later)":""}{ids.includes(item.id)&&item.id!==selectedItem?.id?" (swap)":""}</option>)}</optgroup>)}
        </select>
      </label>
      <div className={styles.editorActions} role="group" aria-label="Move selected navigation shortcut">
        <button type="button" disabled={selected<=0} aria-label={`Move ${selectedItem?.label||"shortcut"} left`} onClick={()=>{change(moveNavigationSlot(ids,selected,selected-1));setSelected(selected-1)}}>← Move left</button>
        <button type="button" disabled={selected>=items.length-1} aria-label={`Move ${selectedItem?.label||"shortcut"} right`} onClick={()=>{change(moveNavigationSlot(ids,selected,selected+1));setSelected(selected+1)}}>Move right →</button>
      </div>
      <button type="button" className={styles.resetLink} onClick={()=>{if(confirmWorkspaceReset("bottom-navigation")){reset();setSelected(0)}}}>Reset toolbar</button>
    </div>}
    <nav className={`${styles.nav} ${editing?styles.editing:""}`} aria-label="PodScape mobile navigation">
      {items.map((item,index)=>{
        const gesture=handlers(index);
        const classes=`${styles.item} ${index===Math.floor(items.length/2)?styles.primary:""} ${!editing&&activeFor(item.href)?styles.active:""} ${editing?styles.jiggling:""} ${editing&&selected===index?styles.selected:""}`;
        const title=editing?`Choose ${item.label} to customize`:item.label;
        const contents=<><span><PodscapeLineIcon name={item.icon}/></span><small>{item.label}</small></>;
        return <button type="button" data-shortcut-index={index} key={item.id} style={editing?{animationDelay:`${index*-70}ms`}:undefined}
             aria-current={!editing&&activeFor(item.href)?"page":undefined}
             aria-label={title} aria-busy={pending&&destination===item.href} className={classes}
             {...gesture} onClick={event=>{gesture.onClick(event);if(!event.defaultPrevented&&!editing&&!activeFor(item.href)&&canLeaveInlineWorkflow()){setDestination(item.href);if((pathname==="/ledger"||pathname.startsWith("/ledger/"))&&item.href.split("?")[0]!=="/ledger"){window.location.assign(item.href);return;}startTransition(()=>router.push(item.href));}}}>
             {contents}{pending&&destination===item.href&&<span className={styles.pendingDot} aria-hidden="true"/>}
           </button>;
      })}
    </nav>
  </>;
}
