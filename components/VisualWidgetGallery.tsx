"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {WidgetGrid,type WidgetSize} from "./WidgetGrid";
import styles from "./VisualWidgetGallery.module.css";
export type VisualWidgetEntry={id:string;title:string;description:string;icon:PodscapeIconName;group:string;added:boolean;size:WidgetSize;options:readonly WidgetSize[];render:(size:WidgetSize)=>ReactNode;onSize:(size:WidgetSize)=>void;onToggle:()=>void;unavailable?:boolean};
const sizeLabel:Record<WidgetSize,string>={small:"Small · short strip",medium:"Medium · square",large:"Large · detailed panel"};
function Preview({entry,size,detail=false}:{entry:VisualWidgetEntry;size:WidgetSize;detail?:boolean}){
 const ref=useRef<HTMLDivElement>(null),frame=useRef<HTMLDivElement>(null);
 const [scale,setScale]=useState(1);
 const [visible,setVisible]=useState(detail);
 useEffect(()=>{if(detail){setVisible(true);return}const node=ref.current;if(!node)return;if(typeof IntersectionObserver==="undefined"){setVisible(true);return}const observer=new IntersectionObserver(([record])=>setVisible(record.isIntersecting),{rootMargin:"80px"});observer.observe(node);return()=>observer.disconnect()},[detail]);
 useEffect(()=>{if(detail||!visible||entry.unavailable)return;const host=ref.current,inner=frame.current;if(!host||!inner)return;const fit=()=>{const w=inner.offsetWidth,h=inner.offsetHeight;setScale(w&&h?Math.min(1,Math.max(0,host.clientWidth-4)/w,Math.max(0,host.clientHeight-4)/h):1)};fit();if(typeof ResizeObserver==="undefined")return;const observer=new ResizeObserver(fit);observer.observe(host);observer.observe(inner);return()=>observer.disconnect()},[detail,visible,entry.unavailable,size]);
 return <div ref={ref} data-gallery-preview={detail?"detail":"thumbnail"} className={styles.preview} data-preview-footprint={size} aria-hidden="true" inert>
  {visible&&!entry.unavailable?<div ref={frame} className={styles.previewFrame} style={detail?undefined:{width:size==="medium"?170:340,transform:"translate(-50%, -50%) scale("+scale+")"}}><WidgetGrid preview={detail?"detail":"thumbnail"}><div data-widget-size={size} data-workspace-block={entry.id}><div data-widget-content>{entry.render(size)}</div></div></WidgetGrid></div>:<div className={styles.placeholder}><PodscapeLineIcon name={entry.icon}/><strong>{entry.title}</strong>{entry.unavailable?<small>Not available for this species</small>:null}</div>}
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
   <Preview key={entry.id+":"+activeSize} entry={entry} size={activeSize} detail/>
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
 return <div ref={root} className={styles.gallery}><div className={styles.tiles}>{ordered.map(item=>{const size=preferredSize(item);return <article key={item.id} className={styles.tile} data-gallery-size={size}>
  <Preview entry={item} size={size}/><div className={styles.tileCaption}><strong>{item.title}</strong><small>{item.added?"✓ Added · ":""}{item.options.map(size=>size[0].toUpperCase()).join(" · ")}</small></div><button type="button" data-gallery-tile={item.id} className={styles.openTile} aria-label={"Preview "+item.title+(item.added?", added":"")} onClick={()=>{scrollPosition.current=root.current?.parentElement?.scrollTop||0;setDraft(item.options.includes(item.size)?item.size:size);setSelected(item.id)}}/>
 </article>})}</div></div>;
}
