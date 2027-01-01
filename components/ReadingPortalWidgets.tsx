"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {PortalMedia,preparePortalImage} from "./PortalMedia";
import {useAutoRotation} from "./useAutoRotation";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import {createPortal} from "react-dom";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import {WidgetBulletin,type WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import extra from "./ReadingPortalWidgets.module.css";
export type BrowseChoice={id:string;label:string;count:number;href:string};
export function BrowseCountsWidget({title,icon,choices,size,noun}:{title:string;icon:PodscapeIconName;choices:BrowseChoice[];size:WidgetSize;noun:string}){
 const [selected,setSelected]=useState("");
 const item=choices.find(c=>c.id===selected)||choices[0];
 return <section className={styles.panel}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header><select aria-label={title+" category"} value={item?.id||""} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select><div className={styles.body}><strong className={styles.result} aria-live="polite">{item?.count??0}</strong><small>Published {noun}</small></div>{item?<Link href={item.href}>Browse {noun} →</Link>:null}{size==="large"?<small>Choose a category to explore its full published catalogue.</small>:null}</section>
}
export type ReadingEntry={id:string;title:string;detail:string;href:string;image?:string|null;imageFit?:"contain"|"cover"};
export function LatestReadingWidget({title,icon,entries,allHref,empty,size}:{title:string;icon:PodscapeIconName;entries:ReadingEntry[];allHref:string;empty:string;size?:WidgetSize}){
 if(size==="small")return <WidgetBulletin title={title} icon={icon} headline={entries[0]?.title||empty} label={entries[0]?.detail} href={entries[0]?.href||allHref} action="Read"/>;
 return <section className={styles.panel}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header><div className={extra.readingList} data-reading-size={size}>{entries.length?entries.slice(0,size==="medium"?2:4).map(e=><Link href={e.href} key={e.id}><span className={extra.readingThumb}>{e.image?<PortalMedia src={e.image} alt="" kind={e.imageFit==="contain"?"logo":"thumbnail"} icon={icon}/>:<PodscapeLineIcon name={icon}/>}</span><div><strong>{e.title}</strong>{e.detail&&e.detail!==e.title?<small>{e.detail}</small>:null}</div><PodscapeLineIcon name="arrow-right"/></Link>):<small>{empty}</small>}</div><Link href={allHref}>View all →</Link></section>
}
export function FeaturedReadingWidget({entry,size,summary,allHref}:{entry?:ReadingEntry;size:WidgetSize;summary?:string;allHref:string}){
 if(size==="small"||!entry)return <WidgetBulletin title="Featured Guide" icon="book" headline={entry?.title||"No published guides yet"} href={entry?.href||allHref} action="Read"/>;
 return <section className={styles.panel+" "+extra.featuredReading} data-reading-size={size}><header><h2>Featured Guide</h2><PodscapeLineIcon name="book"/></header><Link href={entry.href} className={extra.featuredLead}><span className={extra.featuredMedia}>{entry.image?<PortalMedia src={entry.image} alt="" kind="thumbnail" icon="book"/>:<PodscapeLineIcon name="book"/>}</span><div>{entry.detail&&entry.detail!==entry.title?<small>{entry.detail}</small>:null}<strong>{entry.title}</strong>{size==="large"&&summary?<small>{summary}</small>:null}</div></Link><Link href={entry.href}>Read guide →</Link></section>
}
export type ArtEntry={id:string;title:string;image:string;alt:string;artist:string;href:string};
export function PublishedArtWidget({entries,size,title="Card Artwork",action="View card"}:{entries:ArtEntry[];size:WidgetSize;title?:string;action?:string}){
 const [position,setPosition]=useState(0);
 const [preview,setPreview]=useState(false);
 const count=entries.length;
 const touch=useRef<{x:number;y:number}|null>(null),request=useRef(0),suppress=useRef(0);
 const [interacting,setInteracting]=useState(false);
 useEffect(()=>{if(count){void preparePortalImage(entries[position%count]?.image);void preparePortalImage(entries[(position+1)%count]?.image);void preparePortalImage(entries[(position+count-1)%count]?.image)}return()=>{request.current++}},[entries,position,count]);
 const step=(delta:number)=>{if(count<2)return;const next=(position+delta+count)%count,token=++request.current;void preparePortalImage(entries[next]?.image).then(()=>{if(token===request.current)setPosition(next)})};
 useAutoRotation({enabled:count>1&&!preview&&!interacting,delay:5000,revision:position,onAdvance:()=>step(1)});
 const art=entries.length?entries[position%entries.length]:null;
 return <section className={styles.panel+" "+extra.artGallery} data-art-size={size} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}}} onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};setInteracting(true)}} onTouchEnd={e=>{const start=touch.current;touch.current=null;setInteracting(false);if(start){const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){suppress.current=Date.now()+400;step(dx<0?1:-1)}}}} onTouchCancel={()=>{touch.current=null;setInteracting(false)}}><header><h2>{title}</h2><PodscapeLineIcon name="camera"/></header>{art?<><button type="button" className={extra.art} onClick={()=>{if(Date.now()>suppress.current)setPreview(true)}} aria-label={action+": "+art.title}><PortalMedia src={art.image} alt={art.alt||art.title} kind="artwork" icon="podbound" eager/></button><div className={extra.artCaption}><strong title={art.title}>{art.title}</strong>{art.artist?<small title={art.artist}>Art: {art.artist}</small>:null}</div>{size==="large"?<small>{position%entries.length+1} of {entries.length} · Published artwork</small>:null}</>:<div className={styles.body}><small>No published artwork available yet.</small></div>}{preview&&art?createPortal(<PodscapeInfoDialog title={art.title} eyebrow="PodBound artwork" icon="podbound" onClose={()=>setPreview(false)}><img src={art.image} alt={art.alt||art.title} style={{width:"100%",maxHeight:"65vh",objectFit:"contain"}}/>{art.artist?<p>Art: {art.artist}</p>:null}<Link href={art.href} onClick={()=>setPreview(false)}>Full card details →</Link></PodscapeInfoDialog>,document.body):null}</section>
}
