import type {ReactNode} from "react";
import {PodscapeLineIcon,type PodscapeIconName} from "./PodscapeLineIcon";
import styles from "./PortalShell.module.css";

/** Shared functional entrance. Search and shortcut slots retain their own behavior. */
export function PortalShell({title,icon,description,destination,search,shortcuts,actions,className=""}:{
 title:string;icon:PodscapeIconName;description?:string;destination?:ReactNode;search:ReactNode;shortcuts:ReactNode;actions?:ReactNode;className?:string
}){
 return <header className={[styles.shell,className].filter(Boolean).join(" ")} aria-label={title+" portal"} data-portal-shell={title}>
  <div className={styles.destination}><span className={styles.mark} aria-hidden="true"><PodscapeLineIcon name={icon}/></span><div className={styles.copy}><small>PODSCAPE / {title.toUpperCase()}</small>{destination??<><h1>{title}</h1>{description?<p>{description}</p>:null}</>}</div>{actions?<div className={styles.actions}>{actions}</div>:null}</div>
  <div className={styles.search}>{search}</div>
  <div className={styles.shortcuts}>{shortcuts}</div>
 </header>;
}
