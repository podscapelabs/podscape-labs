"use client";
import {Children,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import styles from "./PodscapeHome.module.css";
import {useAutoRotation} from "./useAutoRotation";
export function SpotlightCarousel({children}:{children:ReactNode}){
 const rail=useRef<HTMLDivElement>(null),lastTouch=useRef(0);
 const [hover,setHover]=useState(false),[focused,setFocused]=useState(false),[touching,setTouching]=useState(false),[,setPage]=useState(0),[,setPages]=useState(()=>Math.max(1,Children.count(children)));
 const count=Children.count(children);
 const positions=()=>{const el=rail.current;if(!el)return [0];const max=Math.max(0,el.scrollWidth-el.clientWidth);const start=el.children[0]?.getBoundingClientRect().left??0;const offsets=Array.from(el.children,child=>Math.min(max,Math.max(0,child.getBoundingClientRect().left-start)));return offsets.filter((x,i)=>i===0||Math.abs(x-offsets[i-1])>2)};
 const sync=()=>{const el=rail.current;if(!el)return;const offsets=positions();setPages(offsets.length||1);setPage(offsets.reduce((best,x,i)=>Math.abs(x-el.scrollLeft)<Math.abs(offsets[best]-el.scrollLeft)?i:best,0))};
 const step=(direction:number)=>{const el=rail.current;if(!el)return;const offsets=positions();if(offsets.length<2)return;const current=offsets.reduce((best,x,i)=>Math.abs(x-el.scrollLeft)<Math.abs(offsets[best]-el.scrollLeft)?i:best,0);const next=(current+direction+offsets.length)%offsets.length;el.scrollTo({left:offsets[next],behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches||Math.abs(next-current)>1?"instant":"smooth"})};
 useLayoutEffect(()=>{const el=rail.current;if(!el)return;sync();const observer=new ResizeObserver(sync);observer.observe(el);return()=>observer.disconnect()},[count]);
 useAutoRotation({ignorePreference:true,enabled:count>1&&!hover&&!focused&&!touching,delay:6000,onAdvance:()=>{if(Date.now()-lastTouch.current>5000)step(1)}});
 return <section className={styles.section} aria-label="PodScape Spotlight" onPointerEnter={e=>{if(e.pointerType==="mouse"&&window.matchMedia("(hover: hover) and (pointer: fine)").matches)setHover(true)}} onPointerLeave={()=>setHover(false)} onFocusCapture={e=>{if((e.target as HTMLElement).matches(":focus-visible"))setFocused(true)}} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
 <div className={styles.heading} data-spotlight-heading><h2>PodScape Spotlight</h2></div>
 <div ref={rail} onScroll={sync} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}} onTouchStart={()=>setTouching(true)} onTouchEnd={()=>{lastTouch.current=Date.now();setTouching(false)}} onTouchCancel={()=>{lastTouch.current=Date.now();setTouching(false)}} className={styles.spotlightRail} role="region" aria-roledescription="carousel" aria-label="Curated PodScape highlights" tabIndex={0}>{children}</div>
 </section>
}
