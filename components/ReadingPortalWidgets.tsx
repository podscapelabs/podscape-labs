"use client";
import {useState} from "react";
import Link from "next/link";
import {PortalMedia} from "./PortalMedia";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import {createPortal} from "react-dom";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import type {WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import extra from "./ReadingPortalWidgets.module.css";
export type BrowseChoice={id:string;label:string;count:number;href:string};
export function BrowseCountsWidget({title,icon,choices,size,noun}:{title:string;icon:PodscapeIconName;choices:BrowseChoice[];size:WidgetSize;noun:string}){
 const [selected,setSelected]=useState("");
 const item=choices.find(c=>c.id===selected)||choices[0];
 return <section className={styles.panel}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header><select aria-label={title+" category"} value={item?.id||""} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select><div className={styles.body}><strong className={styles.result} aria-live="polite">{item?.count??0}</strong><small>Published {noun}</small></div>{item?<Link href={item.href}>Browse {noun} →</Link>:null}{size==="large"?<small>Choose a category to explore its full published catalogue.</small>:null}</section>
}
export type ReadingEntry={id:string;title:string;detail:string;href:string;image?:string|null;imageFit?:"contain"|"cover"};
export function LatestReadingWidget({title,icon,entries,allHref,empty}:{title:string;icon:PodscapeIconName;entries:ReadingEntry[];allHref:string;empty:string}){
 return <section className={styles.panel}><header><h2>{title}</h2><PodscapeLineIcon name={icon}/></header><div className={extra.readingList}>{entries.length?entries.slice(0,4).map(e=><Link href={e.href} key={e.id}>{e.image?<span style={{width:44,height:44,flexShrink:0,overflow:"hidden",borderRadius:8}}><PortalMedia src={e.image} alt="" kind={e.imageFit==="contain"?"logo":"thumbnail"} icon={icon}/></span>:null}<div><strong>{e.title}</strong><small>{e.detail}</small></div><PodscapeLineIcon name="arrow-right"/></Link>):<small>{empty}</small>}</div><Link href={allHref}>View all →</Link></section>
}
export type ArtEntry={id:string;title:string;image:string;alt:string;artist:string;href:string};
export function PublishedArtWidget({entries,size,title="Card Artwork",action="View card"}:{entries:ArtEntry[];size:WidgetSize;title?:string;action?:string}){
 const [position,setPosition]=useState(0);
 const [preview,setPreview]=useState(false);
 const art=entries.length?entries[position%entries.length]:null;
 return <section className={styles.panel}><header><h2>{title}</h2><PodscapeLineIcon name="camera"/></header>{art?<><button type="button" className={extra.art} onClick={()=>setPreview(true)} aria-label={action+": "+art.title}><PortalMedia src={art.image} alt={art.alt||art.title} kind="artwork" icon="podbound"/></button><div className={extra.artCaption}><strong title={art.title}>{art.title}</strong>{art.artist?<small title={art.artist}>Art: {art.artist}</small>:null}</div><div className={styles.actions}><button type="button" disabled={entries.length<2} onClick={()=>setPosition(i=>i+1)}>Next</button><button type="button" onClick={()=>setPreview(true)}>{action} →</button></div>{size==="large"?<small>{position%entries.length+1} of {entries.length} · Published artwork</small>:null}</>:<div className={styles.body}><small>No published artwork available yet.</small></div>}{preview&&art?createPortal(<PodscapeInfoDialog title={art.title} eyebrow="PodBound artwork" icon="podbound" onClose={()=>setPreview(false)}><img src={art.image} alt={art.alt||art.title} style={{width:"100%",maxHeight:"65vh",objectFit:"contain"}}/>{art.artist?<p>Art: {art.artist}</p>:null}<Link href={art.href} onClick={()=>setPreview(false)}>Full card details →</Link></PodscapeInfoDialog>,document.body):null}</section>
}
