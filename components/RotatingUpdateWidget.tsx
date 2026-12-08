"use client";
import {useRef,useState,useEffect} from "react";
import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {UpdateDetailDialog,type RecentItem} from "./RecentCategoryCards";
import {createPortal} from "react-dom";
import styles from "./InteractiveWidgets.module.css";
import {useAutoRotation} from "./useAutoRotation";
import {PortalMedia} from "./PortalMedia";
function UpdateThumbnail({item,icon}:{item:RecentItem;icon:PodscapeIconName}){return <span className={styles.rotationThumbnail} aria-hidden="true"><PortalMedia src={item.image} eager alt="" icon={icon} kind={item.imageFit==="contain"?"logo":"thumbnail"}/></span>}
export function RotatingUpdateWidget({title,icon,items,href,empty}:{title:string;icon:PodscapeIconName;items:RecentItem[];href:string;empty:string}){
 const [index,setIndex]=useState(0),[hover,setHover]=useState(false),[focused,setFocused]=useState(false),[touching,setTouching]=useState(false);
 const touch=useRef<{x:number;y:number}|null>(null),suppressClick=useRef(0);
 const [active,setActive]=useState<RecentItem|null>(null);
 const count=items.length;
 const prepared=useRef(new Map<string,Promise<void>>()),request=useRef(0);
 const prepare=(src?:string|null)=>{if(!src)return Promise.resolve();const existing=prepared.current.get(src);if(existing)return existing;const pending=new Promise<void>(resolve=>{const img=new Image();img.onload=()=>{img.decode().catch(()=>{}).then(()=>resolve())};img.onerror=()=>resolve();img.src=src});prepared.current.set(src,pending);return pending};
 useEffect(()=>{void prepare(items[index]?.image);if(count>1){void prepare(items[(index+1)%count]?.image);void prepare(items[(index+count-1)%count]?.image)}return ()=>{request.current++}},[items,index,count]);
 const advance=(delta:number)=>{if(count<2)return;const next=(index+delta+count)%count,token=++request.current;const src=items[next]?.image;void prepare(src).then(()=>{if(request.current===token)setIndex(next)})};
 useAutoRotation({enabled:count>1&&!active&&!hover&&!focused&&!touching,delay:5000,revision:index,onAdvance:()=>advance(1)});
 const item=items[index%Math.max(count,1)];
 const step=advance;
 const content=<><span className={styles.rotationLead}>{item?.image?<UpdateThumbnail key={item.image} item={item} icon={icon}/>:null}<span className={styles.rotationCopy}>{item?.label?<small className={styles.rotationLabel}>{item.label}</small>:null}<strong className={styles.rotationHeadline}>{item?.title||empty}</strong>{item?.meta?<small>{item.meta}</small>:null}</span></span>{item?.description&&!item.meta?<small className={styles.rotationDescription}>{item.description}</small>:null}</>;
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
 </section>{active?.category?createPortal(<UpdateDetailDialog item={active} category={active.category} onClose={()=>setActive(null)}/>,document.body):null}</>
}
