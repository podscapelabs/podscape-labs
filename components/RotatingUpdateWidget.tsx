"use client";
import {useRef,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {UpdateDetailDialog,type RecentItem} from "./RecentCategoryCards";
import {createPortal} from "react-dom";
import styles from "./InteractiveWidgets.module.css";
import {useAutoRotation} from "./useAutoRotation";
import {PortalMedia} from "./PortalMedia";
function UpdateThumbnail({item,icon}:{item:RecentItem;icon:PodscapeIconName}){return <span className={styles.rotationThumbnail} aria-hidden="true"><PortalMedia src={item.image} alt="" icon={icon} kind={item.imageFit==="contain"?"logo":"thumbnail"}/></span>}
export function RotatingUpdateWidget({title,icon,items,href,empty,manualControls=false}:{title:string;icon:PodscapeIconName;items:RecentItem[];href:string;empty:string;manualControls?:boolean}){
 const [index,setIndex]=useState(0),[hover,setHover]=useState(false),[focused,setFocused]=useState(false),[touching,setTouching]=useState(false);
 const touch=useRef<{x:number;y:number}|null>(null),suppressClick=useRef(0);
 const [active,setActive]=useState<RecentItem|null>(null);
 const count=items.length;
 useAutoRotation({enabled:count>1&&!active&&!hover&&!focused&&!touching,delay:5000,revision:index,onAdvance:()=>setIndex(i=>(i+1)%count)});
 const item=items[index%Math.max(count,1)];
 const step=(delta:number)=>{if(count>1)setIndex(i=>(i+delta+count)%count)};
 const content=<><span className={styles.rotationLead}>{item?.image?<UpdateThumbnail key={item.image} item={item} icon={icon}/>:null}<span className={styles.rotationCopy}>{item?.label?<small className={styles.rotationLabel}>{item.label}</small>:null}<strong className={styles.rotationHeadline}>{item?.title||empty}</strong>{item?.meta?<small>{item.meta}</small>:null}</span></span>{item?.description&&(!item.meta||manualControls)?<small className={styles.rotationDescription}>{item.description}</small>:null}</>;
 return <><section className={styles.panel+" "+styles.rotating} aria-label={title} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}}
 onPointerEnter={e=>{if(e.pointerType==="mouse"&&window.matchMedia("(hover: hover) and (pointer: fine)").matches)setHover(true)}}
 onPointerLeave={()=>setHover(false)}
 onFocusCapture={e=>{if((e.target as HTMLElement).matches(":focus-visible"))setFocused(true)}}
 onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}
 onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};setTouching(true)}}
 onTouchEnd={e=>{if(touch.current&&count>1){const dx=e.changedTouches[0].clientX-touch.current.x,dy=e.changedTouches[0].clientY-touch.current.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){step(dx<0?1:-1);suppressClick.current=Date.now()+400}}touch.current=null;setTouching(false)}}
 onTouchCancel={()=>{touch.current=null;setTouching(false)}}
 onClickCapture={e=>{if(Date.now()<suppressClick.current){e.preventDefault();e.stopPropagation()}}}>
 <header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header>
 {item?.category&&item.details!==undefined?<button className={styles.rotationContent+" "+styles.rotationPreviewButton} type="button" onClick={()=>setActive(item)}>{content}</button>:<Link className={styles.rotationContent} href={item?.href||href}>{content}</Link>}
 {manualControls&&count>1?<div className={styles.taskNav}><button type="button" aria-label="Previous bin" onClick={()=>step(-1)}>‹</button><small>{index%count+1} / {count}</small><button type="button" aria-label="Next bin" onClick={()=>step(1)}>›</button></div>:null}
 </section>{active?.category?createPortal(<UpdateDetailDialog item={active} category={active.category} onClose={()=>setActive(null)}/>,document.body):null}</>
}
