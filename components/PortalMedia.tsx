"use client";
import {useState,useRef,useLayoutEffect} from "react";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
const preparedImages=new Map<string,Promise<void>>();
export function preparePortalImage(src?:string|null):Promise<void>{
 if(!src||typeof window==="undefined")return Promise.resolve();
 const existing=preparedImages.get(src);if(existing)return existing;
 const pending=new Promise<void>(resolve=>{const image=new Image();let settled=false;const finish=(failed=false)=>{if(settled)return;settled=true;window.clearTimeout(timer);if(failed)preparedImages.delete(src);resolve()};const timer=window.setTimeout(()=>finish(true),8000);image.onload=()=>{image.decode().catch(()=>{}).then(()=>finish())};image.onerror=()=>finish(true);image.src=src;});
 preparedImages.set(src,pending);if(preparedImages.size>100){const first=preparedImages.keys().next().value;if(first)preparedImages.delete(first)}
 return pending;
}
type MediaKind="species"|"logo"|"thumbnail"|"artwork"|"spotlight"|"avatar";
function ImageContent({src,alt,kind,icon,focalX,focalY,eager}:{src?:string|null;alt:string;kind:MediaKind;icon:PodscapeIconName;focalX:number;focalY:number;eager:boolean}){
 const [failed,setFailed]=useState(false);
 const [preview,setPreview]=useState(false);
 const ref=useRef<HTMLSpanElement>(null);
 useLayoutEffect(()=>{setPreview(Boolean(ref.current?.closest("[data-gallery-preview]")))},[]);
 return <span ref={ref} className="ps-media" data-media-kind={kind}>{src&&!failed?<img src={src} alt={alt} loading={eager||preview?"eager":"lazy"} decoding="async" style={{objectPosition:focalX+"% "+focalY+"%"}} onError={()=>setFailed(true)}/>:<span className="ps-media-fallback" role={alt?"img":undefined} aria-label={alt||undefined} aria-hidden={!alt}><PodscapeLineIcon name={icon}/></span>}</span>
}
export function PortalMedia({src,alt="",kind="thumbnail",icon="camera",focalX=50,focalY=50,eager=false}:{src?:string|null;alt?:string;kind?:MediaKind;icon?:PodscapeIconName;focalX?:number;focalY?:number;eager?:boolean}){
 return <ImageContent key={src||""} src={src} alt={alt} kind={kind} icon={icon} focalX={focalX} focalY={focalY} eager={eager}/>
}
