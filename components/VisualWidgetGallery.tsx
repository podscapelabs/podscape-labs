"use client";
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {WidgetGrid,type WidgetSize} from "./WidgetGrid";
import styles from "./VisualWidgetGallery.module.css";
export type VisualWidgetEntry={id:string;title:string;description:string;icon:PodscapeIconName;group:string;added:boolean;size:WidgetSize;options:readonly WidgetSize[];render:(size:WidgetSize)=>ReactNode;onSize:(size:WidgetSize)=>void;onToggle:()=>void;unavailable?:boolean};
const sizeLabel:Record<WidgetSize,string>={small:"Small · short strip",medium:"Medium · square",large:"Large · detailed panel"};
function Preview({entry,size}:{entry:VisualWidgetEntry;size:WidgetSize}){
 const previewRef=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const node=previewRef.current;const grid=node?.closest("[data-workspace-root]")?.querySelector<HTMLElement>("[data-widget-grid]:not([data-widget-preview-mode])");if(!node||!grid)return;const measure=()=>{const css=getComputedStyle(grid);const columns=css.gridTemplateColumns.split(/\s+/).map(parseFloat).filter(Number.isFinite);const gap=parseFloat(css.columnGap)||0;const width=size==="medium"?columns[0]:size==="small"&&columns.length===4?columns[0]+columns[1]+gap:size==="large"&&columns.length===4?columns[0]+columns[1]+gap:grid.getBoundingClientRect().width;if(width>0){node.style.setProperty("--preview-width",width+"px");node.style.setProperty("--preview-square",Math.min(170,Math.max(148,(grid.getBoundingClientRect().width-gap)/2))+"px")}};measure();const observer=new ResizeObserver(measure);observer.observe(grid);return()=>observer.disconnect()},[size]);
 return <div ref={previewRef} data-gallery-preview="detail" className={styles.preview} data-preview-footprint={size} aria-hidden="true" inert>
  {entry.unavailable?<div className={styles.placeholder}><PodscapeLineIcon name={entry.icon}/><small>Not available for this species</small></div>:
    <WidgetGrid preview="detail"><div data-widget-size={size} data-workspace-block={entry.id}><div data-widget-content>{entry.render(size)}</div></div></WidgetGrid>}
 </div>;
}
function preferredSize(entry:VisualWidgetEntry){return entry.added&&entry.options.includes(entry.size)?entry.size:entry.options.includes("medium")?"medium":entry.options.includes("small")?"small":entry.options[0]||"large"}
export function VisualWidgetGallery({entries}:{entries:VisualWidgetEntry[]}){
 const [selected,setSelected]=useState<string|null>(null),[draft,setDraft]=useState<WidgetSize>("medium");
 const entry=entries.find(item=>item.id===selected);
 const backRef=useRef<HTMLButtonElement>(null),restoreId=useRef<string|null>(null);
 const scrollPosition=useRef(0);
 const root=useRef<HTMLDivElement>(null),touch=useRef<{x:number;y:number}|null>(null);
 const activeSize=entry?.options.includes(draft)?draft:entry?.size||"medium";
 const detailOpen=Boolean(entry);
 useEffect(()=>{if(detailOpen){if(root.current?.parentElement)root.current.parentElement.scrollTop=0;backRef.current?.focus({preventScroll:true})}else if(restoreId.current){const node=Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-gallery-tile]")||[]).find(el=>el.dataset.galleryTile===restoreId.current);if(root.current?.parentElement)root.current.parentElement.scrollTop=scrollPosition.current;node?.focus({preventScroll:true});restoreId.current=null}},[selected,detailOpen]);
 function goBack(){restoreId.current=selected;setSelected(null)}
 function step(delta:number){if(!entry)return;const index=entry.options.indexOf(activeSize);setDraft(entry.options[Math.max(0,Math.min(entry.options.length-1,index+delta))]||activeSize)}
 if(entry)return <div ref={root} className={styles.detail} data-widget-gallery-detail onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();e.preventDefault();goBack()}}}>
  <div className={styles.detailScroll}>
  <button ref={backRef} className={styles.back} type="button" onClick={goBack}><PodscapeLineIcon name="arrow-right"/> Back to widgets</button>
  <div className={styles.detailTitle}><h3>{entry.title}</h3><p>{entry.description}</p></div>
  <div className={styles.stage} onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)}}>
   <Preview key={entry.id+":"+activeSize} entry={entry} size={activeSize}/>
  </div>
  </div>
  <div className={styles.detailFooter}>
  {entry.options.length>1?<div className={styles.variantNav} role="group" aria-label="Widget size previews" onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}}>
   <button data-ps-action="icon" type="button" aria-label="Previous size" disabled={entry.options.indexOf(activeSize)<=0} onClick={()=>step(-1)}><PodscapeLineIcon name="arrow-right"/></button>
   <div className={styles.dots}>{entry.options.map(size=><button key={size} type="button" aria-pressed={size===activeSize} aria-label={sizeLabel[size]} onClick={()=>setDraft(size)}><span/></button>)}</div>
   <button data-ps-action="icon" type="button" aria-label="Next size" disabled={entry.options.indexOf(activeSize)>=entry.options.length-1} onClick={()=>step(1)}><PodscapeLineIcon name="arrow-right"/></button>
  </div>:null}
  <p className={styles.sizeCaption} aria-live="polite">{sizeLabel[activeSize]}{entry.options.length===1?" · Only size":""}</p>
  {entry.unavailable?<p className={styles.notice}>This species does not have this information yet. Your choice applies to other species.</p>:null}
  <div className={styles.detailActions}><button data-ps-action="primary" type="button" className={styles.primary} disabled={entry.added&&entry.size===activeSize} onClick={()=>{entry.onSize(activeSize);if(!entry.added)entry.onToggle();goBack()}}>{entry.added?(entry.size===activeSize?"Added":"Apply size"):"＋ Add Widget"}</button>{entry.added?<button data-ps-action="secondary" type="button" className={styles.remove} onClick={()=>{entry.onToggle();goBack()}}>Remove Widget</button>:null}</div>
 </div>
 </div>;
 const groups=[...new Set(entries.map(item=>item.group))];
 const ordered=groups.flatMap(group=>entries.filter(item=>item.group===group));
 return <div ref={root} className={styles.gallery}><div className={styles.tiles}>{ordered.map(item=>{const size=preferredSize(item);return <button key={item.id} type="button" data-gallery-tile={item.id} className={styles.libraryCard}
   aria-label={["Preview "+item.title,item.added?"Added":"",item.unavailable?"Unavailable for this species":""].filter(Boolean).join(", ")}
   onClick={()=>{scrollPosition.current=root.current?.parentElement?.scrollTop||0;setDraft(item.options.includes(item.size)?item.size:size);setSelected(item.id)}}>
   <span className={styles.cardIcon}><PodscapeLineIcon name={item.icon}/></span>
   <strong>{item.title}</strong>
   <small>{item.options.map(option=>option[0].toUpperCase()).join(" · ")}{item.added?" · Added":""}{item.unavailable?" · Unavailable":""}</small>
 </button>})}</div></div>;
}
