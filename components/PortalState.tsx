import Link from "next/link";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import type {ReactNode} from "react";
export function PortalState({kind,title,description,icon,action}:{kind:"loading"|"empty"|"error"|"success";title:string;description?:string;icon?:PodscapeIconName;action?:ReactNode}){
 return <section className="ps-state" data-state-kind={kind} role={kind==="error"?"alert":"status"} aria-busy={kind==="loading"}>{kind==="loading"?<span className="ps-state-skeleton" aria-hidden="true"/>:<span className="ps-state-icon"><PodscapeLineIcon name={icon||(kind==="success"?"check":kind==="error"?"news":"grid")}/></span>}<strong>{title}</strong>{description?<p>{description}</p>:null}{action}</section>
}
export function EmptyPortal({title,description,href,label}:{title:string;description?:string;href:string;label:string}){return <PortalState kind="empty" title={title} description={description} action={<Link data-ps-action="secondary" href={href}>{label}</Link>}/>}
