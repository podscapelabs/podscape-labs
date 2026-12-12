"use client";
import {useState,type ReactNode} from "react";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import styles from "./SpeciesProfile.module.css";
import type {PodscapeIconName} from "./PodscapeLineIcon";
export function SpeciesCompactWidget({title,icon,facts,children}:{title:string;icon:PodscapeIconName;facts:{label:string;value:string|number}[];children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <><section className={styles.factCard}>
  <header><h2>{title}</h2><button type="button" aria-label={"Open "+title+" details"} onClick={()=>setOpen(true)}>Details</button></header>
  {facts.length?<dl data-swipe-navigation="local" className={styles.factRail} tabIndex={facts.length>1?0:undefined} aria-label={title+" facts"}>
   {facts.map((fact,index)=><div key={fact.label}><dt>{fact.label}{facts.length>1?` · ${index+1}/${facts.length}`:""}</dt><dd>{fact.value}</dd></div>)}
  </dl>:<small>See available research</small>}
 </section>{open?<PodscapeInfoDialog eyebrow="INDEX · SPECIES PROFILE" title={title} icon={icon} onClose={()=>setOpen(false)}>{children}</PodscapeInfoDialog>:null}</>
}
