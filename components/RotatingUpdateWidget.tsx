"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {UpdateDetailDialog,type RecentItem} from "./RecentCategoryCards";
import {createPortal} from "react-dom";
import styles from "./InteractiveWidgets.module.css";
function UpdateThumbnail({item,icon}:{item:RecentItem;icon:PodscapeIconName}){
 const [failed,setFailed]=useState(false);
 return <span className={styles.rotationThumbnail} aria-hidden="true">{!failed&&item.image?<img src={item.image} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)} onLoad={e=>{const {naturalWidth:w,naturalHeight:h}=e.currentTarget;if(item.imageFit==="contain"&&h>0&&(w/h<.65||w/h>2.5))setFailed(true)}}/>:<PodscapeLineIcon name={icon}/>}</span>;
}
export function RotatingUpdateWidget({title,icon,items,href,empty}:{title:string;icon:PodscapeIconName;items:RecentItem[];href:string;empty:string}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hover,setHover]=useState(false),[focused,setFocused]=useState(false),[touching,setTouching]=useState(false);
 const touch=useRef<{x:number;y:number}|null>(null),suppressClick=useRef(0);
 const [active,setActive]=useState<RecentItem|null>(null);
 const count=items.length;
 useEffect(()=>{if(count<2||active||paused||hover||focused||touching||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=window.setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%count)},5000);return()=>clearInterval(timer)},[count,active,paused,hover,focused,touching,index]);
 const item=items[index%Math.max(count,1)];
 const step=(delta:number)=>{if(count>1)setIndex(i=>(i+delta+count)%count)};
 const content=<><span className={styles.rotationLead}>{item?.image?<UpdateThumbnail key={item.image} item={item} icon={icon}/>:null}<span className={styles.rotationCopy}>{item?.label?<small className={styles.rotationLabel}>{item.label}</small>:null}<strong className={styles.rotationHeadline}>{item?.title||empty}</strong>{item?.meta?<small>{item.meta}</small>:null}</span></span>{item?.description&&!item.meta?<small className={styles.rotationDescription}>{item.description}</small>:null}</>;
 return <><section className={styles.panel+" "+styles.rotating} aria-label={title}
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
 {count>1?<div className={styles.rotationControls}><button type="button" aria-label={paused?"Resume rotation":"Pause rotation"} onClick={()=>{setPaused(p=>!p);setFocused(false)}}>{paused?"▶":"Ⅱ"}</button><button type="button" aria-label="Next update" onClick={()=>step(1)}>{index%count+1}/{count} ›</button></div>:null}</section>{active?.category?createPortal(<UpdateDetailDialog item={active} category={active.category} onClose={()=>setActive(null)}/>,document.body):null}</>
}
