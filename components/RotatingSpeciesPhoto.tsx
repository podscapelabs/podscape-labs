"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import {useAutoRotation} from "./useAutoRotation";
import type {ApprovedSpeciesPhoto} from "@/lib/approved-species-photos";

export function RotatingSpeciesPhoto({
 official,officialAlt="",approved=[],className="",positionX=50,positionY=50,zoom=1,mode="card",eager=false
}:{
 official?:string|null;officialAlt?:string;approved?:ApprovedSpeciesPhoto[];
 className?:string;positionX?:number;positionY?:number;zoom?:number;
 mode?:"card"|"hero";eager?:boolean;
}){
 const [index,setIndex]=useState(0);
 const anchor=useRef<HTMLSpanElement>(null);
 const [visible,setVisible]=useState(false);
 const available=approved.length+(official?1:0);
 const rotating=available>1&&(mode==="hero"||visible);
 const nextReady=useRef<string|null>(null);
 const active=index%Math.max(available,1);
 const next=(active+1)%Math.max(available,1);
 const nextOfficial=Boolean(official)&&next===0;
 const nextSrc=nextOfficial?official:approved[official?next-1:next]?.url;
 const nextKey=JSON.stringify([next,nextSrc,mode]);
 const sizes=mode==="hero"?"(max-width: 720px) 65vw, 540px":"(max-width: 600px) 45vw, (max-width: 1100px) 28vw, 220px";
 useEffect(()=>{if(mode==="hero"||available<=1)return;const target=anchor.current;if(!target||typeof IntersectionObserver==="undefined")return;const observer=new IntersectionObserver(entries=>setVisible(entries.some(entry=>entry.isIntersecting)));observer.observe(target);return()=>observer.disconnect()},[mode,available]);
 useAutoRotation({enabled:rotating,delay:9000,revision:active,onAdvance:()=>{if(nextReady.current===nextKey)setIndex(value=>(value+1)%available)}});
 const markReady=(event:React.SyntheticEvent<HTMLImageElement>)=>{const image=event.currentTarget;void image.decode().then(()=>{if(image.isConnected)nextReady.current=nextKey}).catch(()=>{})};
 const isOfficial=Boolean(official)&&active===0;
 const community=approved[official?active-1:active];
 const sharedStyle:React.CSSProperties={
  objectFit:"cover",
  objectPosition:isOfficial?`${positionX}% ${positionY}%`:"center",
  transform:isOfficial?`scale(${zoom})`:"none",
 };
 if(!official&&!community)return null;
 return <>
  {mode==="card"&&available>1?<span ref={anchor} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none"}}/>:null}
  {isOfficial&&official?
   <Image className={className} src={official} alt={officialAlt} fill sizes={sizes} loading={mode==="hero"||eager?"eager":"lazy"} decoding="async" style={sharedStyle}/>:
   community?<img className={className} src={community.url} alt={`Community species photo by ${community.credit}`} loading={mode==="hero"||eager?"eager":"lazy"} decoding="async" style={{position:"absolute",inset:0,width:"100%",height:"100%",...sharedStyle}}/>:null}
  {rotating&&nextSrc?<span key={nextKey} aria-hidden="true" style={{position:"absolute",inset:0,opacity:0,pointerEvents:"none",overflow:"hidden"}}>{nextOfficial?<Image src={nextSrc} alt="" fill sizes={sizes} loading="eager" onLoad={markReady}/>:<img src={nextSrc} alt="" loading="eager" onLoad={markReady} style={{width:"100%",height:"100%",objectFit:"cover"}}/>}</span>:null}
  {community&&mode==="hero"?<span aria-label={`Community photo by ${community.credit}`} style={{position:"absolute",right:12,bottom:12,zIndex:2,padding:"5px 9px",borderRadius:9,fontSize:10,background:"rgba(10,21,15,.78)",color:"#fff",pointerEvents:"none"}}>Photo: {community.credit}</span>:null}
 </>;
}
