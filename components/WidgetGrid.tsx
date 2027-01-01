"use client";
import {useLayoutEffect,useRef,useState,type ReactNode} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {defaultWidgetSize,normalizeWidgetSizes,supportedSizes,type GridPortal,type WidgetSize} from "./widget-grid-model";
import styles from "./WidgetGrid.module.css";
export type {WidgetSize} from "./widget-grid-model";
export function useWidgetSizes(portal:GridPortal,scope:string){
 const key="podscape-widget-sizes-v1:"+portal+":"+scope;
 const [saved,setSaved]=useState<{key:string;values:Record<string,WidgetSize>}>({key:"",values:{}});
 const [notice,setNotice]=useState("");
 const values=saved.key===key?saved.values:{};
 useLayoutEffect(()=>{
  const load=()=>{try{setSaved({key,values:normalizeWidgetSizes(portal,JSON.parse(localStorage.getItem(key)||"null"))})}catch{setSaved({key,values:{}})}};
  load();setNotice("");const sync=(event:StorageEvent)=>{if(event.key===key)load()};window.addEventListener("storage",sync);return ()=>window.removeEventListener("storage",sync);
 },[key,portal]);
 function save(next:Record<string,WidgetSize>){setSaved({key,values:next});try{localStorage.setItem(key,JSON.stringify(next));setNotice("")}catch{setNotice("Widget sizes changed for this session but could not be saved.")}}
 const sizeFor=(id:string)=>values[id]??defaultWidgetSize(portal,id);
 const resize=(id:string,size:WidgetSize)=>{if(supportedSizes(portal,id).includes(size))save({...values,[id]:size})};
 return {ready:saved.key===key,sizeFor,resize,reset:()=>save({}),supported:(id:string)=>supportedSizes(portal,id),notice};
}
export function WidgetSizePicker({label,value,options,onChange,compact=false}:{label:string;value:WidgetSize;options:readonly WidgetSize[];onChange:(size:WidgetSize)=>void;compact?:boolean}){
 if(compact)return <div className={styles.canvasSizes} role="group" aria-label={label+" widget size"}>{options.map(size=><button type="button" key={size} aria-pressed={value===size} aria-label={label+": "+size} onClick={()=>onChange(size)}>{size==="small"?"S":size==="medium"?"M":"L"}</button>)}</div>;
 if(options.length===1)return <p className={styles.sizeFixed} aria-label={label+" available size"}>{options[0]==="large"?"Large only":options[0]==="medium"?"Medium only":"Small only"}</p>;
 return <label className={styles.sizePicker}><span>Size</span><select aria-label={label+" widget size"} value={value} onChange={event=>onChange(event.target.value as WidgetSize)}>{options.map(size=><option value={size} key={size}>{size==="small"?"Small · short strip":size==="medium"?"Medium · square":"Large · detailed panel"}</option>)}</select></label>
}
export function WidgetGrid({children,preview}:{children:ReactNode;preview?:"thumbnail"|"detail"}){const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const grid=ref.current;if(!grid||preview||typeof ResizeObserver==="undefined")return;
  const desktop=window.matchMedia("(min-width:900px)");
  const items=Array.from(grid.children).filter((el):el is HTMLElement=>el instanceof HTMLElement&&el.hasAttribute("data-widget-size"));
  const reset=()=>{grid.removeAttribute("data-compact-desktop");items.forEach(el=>el.style.removeProperty("--widget-row-span"))};
  const measure=()=>{
   if(!desktop.matches||!items.length||items.some(el=>el.dataset.widgetEditing==="true"||!el.getBoundingClientRect().height)){reset();return}
   for(const el of items){const span=String(Math.ceil((el.getBoundingClientRect().height+10)/4));if(el.style.getPropertyValue("--widget-row-span")!==span)el.style.setProperty("--widget-row-span",span)}
   grid.dataset.compactDesktop="true";
  };
  const observer=new ResizeObserver(measure);items.forEach(el=>observer.observe(el));desktop.addEventListener("change",measure);measure();
  return()=>{observer.disconnect();desktop.removeEventListener("change",measure);reset()};
 },[children,preview]);
 return <div ref={ref} className={styles.grid} data-widget-grid data-widget-preview-mode={preview} inert={preview?true:undefined}>{children}</div>}
export function WidgetMetric({title,icon,metrics,children,href,action,onAction,note,progress,tone="neutral"}:{title:string;icon:PodscapeIconName;metrics:{label:string;value:string|number}[];children?:ReactNode;href?:string;action?:string;onAction?:()=>void;note?:string;progress?:{value:number;max:number;label:string};tone?:"neutral"|"attention"|"positive"}){
 return <section className={styles.metric} aria-label={title} data-widget-tone={tone}><header><h2>{title}</h2><span className={styles.widgetGlyph}><PodscapeLineIcon name={icon}/></span></header>
 <div className={styles.metrics} data-metric-count={metrics.length}>{metrics.map(item=><div key={item.label}><strong data-text-value={typeof item.value==="string"&&!/^[#\d.,+%\-–— ]+$/.test(item.value)?true:undefined} title={String(item.value)}>{typeof item.value==="number"?item.value.toLocaleString("en-CA"):item.value}</strong><small>{item.label}</small></div>)}</div>
 {children}{progress?<div className={styles.levelProgress}><progress aria-label={progress.label} value={Math.max(0,Math.min(progress.value,progress.max))} max={Math.max(1,progress.max)}/><small>{progress.label}</small></div>:null}{note?<p>{note}</p>:null}{onAction?<button data-ps-action="widget-link" type="button" onClick={onAction}><span>{action||"Open"}</span><PodscapeLineIcon name="arrow-right"/></button>:href?<Link data-ps-action="widget-link" href={href}><span>{action||"Open"}</span><PodscapeLineIcon name="arrow-right"/></Link>:null}</section>
}

/** Compact news/reading card: the headline is the surface, not a nested card. */
export function WidgetBulletin({title,icon,label,headline,description,detail,href,onAction,action="Read more"}:{title:string;icon:PodscapeIconName;label?:string;headline:string;description?:string;detail?:string;href:string;onAction?:()=>void;action?:string}){
 const content=<><header><h2>{title}</h2><span className={styles.widgetGlyph}><PodscapeLineIcon name={icon}/></span></header><div className={styles.bulletinBody}>{label?<small className={styles.eyebrow}>{label}</small>:null}<strong className={styles.headline}>{headline}</strong>{description?<p>{description}</p>:null}{detail?<small>{detail}</small>:null}</div><span className={styles.action}><span>{action}</span><PodscapeLineIcon name="arrow-right"/></span></>;
 return onAction?<button type="button" onClick={onAction} className={styles.bulletin} aria-label={title+": "+headline}>{content}</button>:<Link href={href} className={styles.bulletin} aria-label={title+": "+headline}>{content}</Link>
}
