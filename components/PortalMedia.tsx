"use client";
import {useState,useRef,useLayoutEffect} from "react";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
type MediaKind="species"|"logo"|"thumbnail"|"artwork"|"spotlight"|"avatar";
function ImageContent({src,alt,kind,icon,focalX,focalY,eager}:{src?:string|null;alt:string;kind:MediaKind;icon:PodscapeIconName;focalX:number;focalY:number;eager:boolean}){
 const [failed,setFailed]=useState(false);
 const [preview,setPreview]=useState(false);
 const ref=useRef<HTMLSpanElement>(null);
 useLayoutEffect(()=>{setPreview(Boolean(ref.current?.closest("[data-gallery-preview]")))},[]);
 return <span ref={ref} className="ps-media" data-media-kind={kind}>{src&&!failed?<img src={src} alt={alt} loading={eager||preview?"eager":"lazy"} decoding={eager?"sync":"async"} style={{objectPosition:focalX+"% "+focalY+"%"}} onError={()=>setFailed(true)} onLoad={e=>{const {naturalWidth:w,naturalHeight:h}=e.currentTarget;if(kind==="logo"&&h>0&&(w/h<.65||w/h>2.5))setFailed(true)}}/>:<span className="ps-media-fallback" role={alt?"img":undefined} aria-label={alt||undefined} aria-hidden={!alt}><PodscapeLineIcon name={icon}/></span>}</span>
}
export function PortalMedia({src,alt="",kind="thumbnail",icon="camera",focalX=50,focalY=50,eager=false}:{src?:string|null;alt?:string;kind?:MediaKind;icon?:PodscapeIconName;focalX?:number;focalY?:number;eager?:boolean}){
 return <ImageContent key={src||""} src={src} alt={alt} kind={kind} icon={icon} focalX={focalX} focalY={focalY} eager={eager}/>
}
