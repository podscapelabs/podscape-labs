"use client";
import {useEffect,useRef,useState} from "react";
import {useAutoRotation} from "./useAutoRotation";
import styles from "./SpeciesProfile.module.css";

type Slide = {id:string;url:string;credit?:string};
export function SpeciesGalleryTile({name,slides,onAdd}:{name:string;slides:Slide[];onAdd:()=>void}){
 const rail=useRef<HTMLDivElement>(null);
 const [index,setIndex]=useState(0);
 const [visible,setVisible]=useState(false);
 const [touching,setTouching]=useState(false);
 const [focused,setFocused]=useState(false);
 const count=slides.length;
 useEffect(()=>{
  const node=rail.current;
  if(!node)return;
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(node);
  return ()=>observer.disconnect();
 },[count]);
 useAutoRotation({enabled:count>1&&visible&&!touching&&!focused,delay:6000,revision:index,onAdvance:()=>{
  const node=rail.current;
  if(node&&!node.closest("[inert]"))node.scrollTo({left:((index+1)%count)*node.clientWidth,behavior:"smooth"});
 }});
 return <section className={styles.galleryTile}>
  <header><h2>Photo Gallery</h2><button type="button" onClick={onAdd} aria-label="Add a species photo">+ Photo</button></header>
  {count?<div ref={rail} data-swipe-navigation="local" className={styles.photoRail} tabIndex={0} aria-label={name+" photos"}
   onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
   onTouchStart={()=>setTouching(true)} onTouchEnd={()=>setTouching(false)} onTouchCancel={()=>setTouching(false)}
   onScroll={event=>{const node=event.currentTarget;if(node.clientWidth)setIndex(Math.round(node.scrollLeft/node.clientWidth))}}>
   {slides.map((slide,i)=><figure key={slide.id}><img src={slide.url} alt={name+" photograph "+(i+1)} loading="lazy"/><figcaption>{i+1}/{count}{slide.credit?" · "+slide.credit:""}</figcaption></figure>)}
  </div>:<small>No photos yet.</small>}
 </section>;
}
