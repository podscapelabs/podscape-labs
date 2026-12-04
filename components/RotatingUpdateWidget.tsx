"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import type {RecentItem} from "./RecentCategoryCards";
import styles from "./InteractiveWidgets.module.css";
export function RotatingUpdateWidget({title,icon,items,href,empty}:{title:string;icon:PodscapeIconName;items:RecentItem[];href:string;empty:string}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hold,setHold]=useState(false);
 const touch=useRef<number|null>(null);
 const count=items.length;
 useEffect(()=>{if(count<2||paused||hold||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=window.setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%count)},7000);return()=>clearInterval(timer)},[count,paused,hold]);
 const item=items[index%Math.max(count,1)];
 return <section className={styles.panel+" "+styles.rotating} aria-label={title} onMouseEnter={()=>setHold(true)} onMouseLeave={()=>setHold(false)} onFocusCapture={()=>setHold(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHold(false)}} onTouchStart={e=>{touch.current=e.touches[0].clientX;setHold(true)}} onTouchEnd={e=>{if(touch.current!==null&&count>1){const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>40)setIndex(i=>(i+(dx<0?1:count-1))%count)}touch.current=null;setHold(false)}} onTouchCancel={()=>{touch.current=null;setHold(false)}}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header><Link className={styles.rotationContent} href={item?.href||href}>{item?.image?<span className={styles.rotationImage}><img src={item.image} alt="" loading="lazy" style={{objectFit:item.imageFit||"cover"}}/></span>:null}<span className={styles.rotationCopy}>{item?.label?<small className={styles.rotationLabel}>{item.label}</small>:null}<strong className={styles.rotationHeadline}>{item?.title||empty}</strong>{item?.meta?<small>{item.meta}</small>:item?.description?<small className={styles.rotationDescription}>{item.description}</small>:null}</span></Link>{count>1?<div className={styles.rotationControls}><button type="button" aria-label={paused?"Resume rotation":"Pause rotation"} onClick={()=>setPaused(p=>!p)}>{paused?"▶":"Ⅱ"}</button><button type="button" aria-label="Next update" onClick={()=>setIndex(i=>(i+1)%count)}>{index%count+1}/{count} ›</button></div>:null}</section>
}
