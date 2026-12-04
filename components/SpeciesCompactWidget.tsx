"use client";
import {useState,type ReactNode} from "react";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import {WidgetMetric} from "./WidgetGrid";
import type {PodscapeIconName} from "./PodscapeLineIcon";
export function SpeciesCompactWidget({title,icon,facts,children}:{title:string;icon:PodscapeIconName;facts:{label:string;value:string|number}[];children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <><WidgetMetric title={title} icon={icon} metrics={facts.length?facts:[{label:"See available research",value:"Details"}]} onAction={()=>setOpen(true)} action="Details"/>{open?<PodscapeInfoDialog eyebrow="INDEX · SPECIES PROFILE" title={title} icon={icon} onClose={()=>setOpen(false)}>{children}</PodscapeInfoDialog>:null}</>
}
