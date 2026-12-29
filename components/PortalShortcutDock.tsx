"use client";
import {canLeaveInlineWorkflow} from "./inline-workflow-guard";
import {shortcutDisplayLabel} from "./shortcut-display";
import {useLayoutEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {useShortcutEditor} from "./useShortcutEditor";
import {moveNavigationSlot} from "./navigation-customization";
import {confirmWorkspaceReset} from "./workspace-edit-standards";
import styles from "./PortalShortcutDock.module.css";
import homeStyles from "./PodscapeHome.module.css";

export type PortalShortcut={id:string;label:string;icon:PodscapeIconName;href?:string;onClick?:()=>void;description?:string;legacy?:boolean;disabled?:boolean;active?:boolean};
const limit=6;
function normalized(value:unknown,available:string[],defaults:string[]):string[]{
 const seen=new Set<string>();
 const saved=Array.isArray(value)?value.filter((id):id is string=>typeof id==="string"):defaults;
 const selected:string[]=[];
 for(const id of saved){if(available.includes(id)&&!seen.has(id)&&selected.length<limit){seen.add(id);selected.push(id)}}
 // Keep exactly six slots, including for users who tried expanded docks in preview.
 const target=limit;
 for(const id of [...defaults,...available]){
  if(selected.length>=target)break;
  if(available.includes(id)&&!seen.has(id)){seen.add(id);selected.push(id)}
 }
 return selected;
}
/** Available features stay in the library; only chosen shortcuts occupy portal space.
 * All regular actions stay one click; press-and-hold enters the existing jiggle editor.
 */
export function PortalShortcutDock({portal,label,features,defaults,scope="guest",className=""}:{
 portal:string;label:string;features:PortalShortcut[];defaults:string[];scope?:string;className?:string
}){
 const router=useRouter();
 const available=features.map(item=>item.id);
 const storageKey="podscape-portal-shortcuts-v1:"+portal+":"+scope;
 const normalizeSaved=(value:unknown)=>{
  const aliases:Record<string,Record<string,string>>={colonies:{manager:"bins",colonies:"bins",care:"bins",bulkcare:"bins"},shop:{community:"vendors"},"leaf-ledger":{collections:"collection",search:"discover"},podbound:{species:"ledger",fullshop:"shop"}};
  if(portal==="shop"&&Array.isArray(value)&&["products|categories|featured|vendors|recent|search","products|categories|vendors|recent|history|cart"].includes(value.join("|")))return normalized(defaults,available,defaults);
  return normalized(Array.isArray(value)?value.map(id=>typeof id==="string"?(aliases[portal]?.[id]||id):id):value,available,defaults);
 };
 const [ids,setIds]=useState(()=>normalized(defaults,available,defaults));
 const [loadedKey,setLoadedKey]=useState("");
 const ready=loadedKey===storageKey;
 const [notice,setNotice]=useState("");
 useLayoutEffect(()=>{
  try{const saved=localStorage.getItem(storageKey);setIds(normalizeSaved(saved?JSON.parse(saved):defaults))}catch{setIds(normalized(defaults,available,defaults))}
  setLoadedKey(storageKey);setNotice("");
 const sync=(event:StorageEvent)=>{if(event.key===storageKey){try{setIds(normalizeSaved(event.newValue?JSON.parse(event.newValue):defaults))}catch{setIds(normalized(defaults,available,defaults))}}};window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync);
 // Storage scope changes must reload that portal's own choices, not another user's.
 },[storageKey]);
 const update=(next:string[])=>{const valid=normalized(next,available,defaults);setIds(valid);try{localStorage.setItem(storageKey,JSON.stringify(valid));setNotice("")}catch{setNotice("Shortcuts could not be saved on this device.")}};
 const {editing,setEditing,selected,setSelected,handlers,done}=useShortcutEditor(ids,update);
 const current=features.find(item=>item.id===ids[selected])||features[0];
 const replace=(id:string)=>{
  const next=[...ids],found=next.indexOf(id);
  if(found>=0){[next[selected],next[found]]=[next[found],next[selected]]}
  else next[selected]=id;
  update(next);
 };
 if(!ready)return <div data-shortcut-placeholder aria-busy="true" aria-label="Loading shortcuts"/>;
 return <section className={[styles.dock,className].filter(Boolean).join(" ")} aria-label={label} data-portal-shortcuts={portal} data-ready={ready}>
  {!editing?<button className={homeStyles.shortcutKeyboardEdit} type="button" onClick={()=>setEditing(true)}>Edit shortcuts</button>:null}
  {editing?<div className={styles.editor} role="region" aria-label={"Customize "+label}>
   <div className={styles.editorHead}><strong>Arrange your shortcuts</strong><button data-ps-action="primary" type="button" className={homeStyles.jiggleDone} onClick={done}>Done</button></div>
   <p>Hold and drag to reorder. Tap a shortcut to choose a different action from the library. Six slots stay visible.</p>
   <label>Replace {current?.label||"shortcut"}
    <select value={current?.id||""} onChange={e=>replace(e.target.value)}>
     {features.filter(item=>!item.legacy||ids.includes(item.id)).map(item=><option key={item.id} value={item.id}>{item.label}{ids.includes(item.id)&&item.id!==current?.id?" (swap)":""}</option>)}
    </select>
   </label>
   <div className={styles.move} role="group" aria-label="Move selected shortcut">
    <button type="button" disabled={selected===0} onClick={()=>{update(moveNavigationSlot(ids,selected,selected-1));setSelected(selected-1)}}>← Left</button>
    <button type="button" disabled={selected>=ids.length-1} onClick={()=>{update(moveNavigationSlot(ids,selected,selected+1));setSelected(selected+1)}}>Right →</button>
    <button type="button" onClick={()=>{if(confirmWorkspaceReset("portal-shortcuts")){update(defaults);setSelected(0)}}}>Reset</button>
   </div>
  </div>:null}
  {notice?<p role="status">{notice}</p>:null}
  <nav className={`${homeStyles.shortcuts} ${styles.grid}`} data-count={ids.length} aria-label={label}>
   {ids.map((id,index)=>{
    const item=features.find(entry=>entry.id===id);if(!item)return null;
    const gesture=handlers(index);
    return <button type="button" key={id} data-shortcut-index={index} data-shortcut-selected={editing&&selected===index?"true":undefined} aria-pressed={editing?selected===index:item.active} data-active={!editing&&item.active?"true":undefined} aria-disabled={!editing&&item.disabled?true:undefined} className={[homeStyles.shortcut,styles.shortcut,editing?styles.jiggling:"",editing&&selected===index?styles.selected:""].filter(Boolean).join(" ")}
     aria-label={editing?"Choose or drag "+item.label:item.label}
     aria-description="Press and hold to rearrange or replace. Keyboard: F2."
     {...gesture} onKeyDown={e=>{if(e.key==="F2"){e.preventDefault();setSelected(index);setEditing(true)}}}
     onClick={e=>{gesture.onClick(e);if(!e.defaultPrevented&&!editing&&!item.disabled){if(item.onClick){if(canLeaveInlineWorkflow())item.onClick();}else if(item.href?.startsWith("#")){if(!canLeaveInlineWorkflow())return;const target=document.getElementById(item.href.slice(1));if(target){target.scrollIntoView({block:"start"});if(target.matches('form[role="search"]'))target.querySelector<HTMLInputElement>('input[type="search"]')?.focus({preventScroll:true});history.replaceState(null,"",location.pathname+location.search+item.href)}else router.push(item.href)}else if(item.href&&canLeaveInlineWorkflow())router.push(item.href)}}}>
     <span className={homeStyles.shortcutIcon}><PodscapeLineIcon name={item.icon}/></span><span className={styles.shortcutLabel} title={item.label}>{shortcutDisplayLabel(item.label)}</span>
    </button>
   })}
  </nav>
 </section>;
}
