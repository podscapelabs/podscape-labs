import type {ReactNode} from "react";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./ManagerWorkflowPanel.module.css";
export function PortalInlinePanel({title,children,onClose,closeHref,disabled=false,dirty=false,saving=false,actions}:{title:string;children:ReactNode;onClose?:()=>void;closeHref?:string;disabled?:boolean;dirty?:boolean;saving?:boolean;actions?:ReactNode}){
 return <section className={styles.panel} data-ps-inline-panel data-dirty={dirty?"true":undefined} data-saving={saving?"true":undefined} aria-label={title}>
 <header className={styles.header}><div><h2>{title}</h2>{actions}</div>{onClose?<button data-ps-action="icon" type="button" onClick={onClose} disabled={disabled} aria-label="Close workflow"><PodscapeLineIcon name="close"/></button>:closeHref?<a data-ps-action="icon" href={closeHref} aria-label="Close workflow"><PodscapeLineIcon name="close"/></a>:null}</header>{children}</section>
}
