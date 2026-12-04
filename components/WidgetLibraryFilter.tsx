"use client";
import {useRef} from "react";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./PodscapeHome.module.css";

export type WidgetLibraryView="all"|"available"|"added";
export function widgetMatchesView(added:boolean,view:WidgetLibraryView){
 return view==="all"||(view==="added"?added:!added);
}
/** Same controls and language in every editable portal. */
export function WidgetLibraryFilter({view,onChange,added,total,query,onQueryChange,matchCount}:{view:WidgetLibraryView;onChange:(v:WidgetLibraryView)=>void;added:number;total:number;query:string;onQueryChange:(q:string)=>void;matchCount:number}){
 const inputRef=useRef<HTMLInputElement>(null);
 const options:[WidgetLibraryView,string,number][]=[
  ["all","All",total],["available","Available",Math.max(0,total-added)],["added","Added",added]
 ];
 return <div className={styles.widgetLibraryControls}>
  <div className={styles.widgetLibrarySearch} role="search" aria-label="Search widget library"><PodscapeLineIcon name="search"/><input ref={inputRef} type="search" aria-label="Search widgets" placeholder="Search widgets…" value={query} maxLength={120} autoComplete="off" onChange={e=>onQueryChange(e.target.value)}/>{query?<button type="button" aria-label="Clear widget search" onClick={()=>{onQueryChange("");inputRef.current?.focus()}}><PodscapeLineIcon name="close"/></button>:null}</div>
  <div className={styles.widgetLibraryFilter} role="group" aria-label="Filter widget library">
  {options.map(([id,label,count])=><button key={id} type="button" aria-pressed={view===id} aria-label={`${label} widgets (${count})`} onClick={()=>onChange(id)}>{label}<span aria-hidden="true">{count}</span></button>)}
 </div>
  {query.trim()?<p className={styles.widgetSearchCount} role="status">{matchCount} matching {matchCount===1?"widget":"widgets"}</p>:null}
 </div>;
}

export function WidgetLibraryEmptyState({view,query="",onClear}:{view:WidgetLibraryView;query?:string;onClear?:()=>void}){
 if(query.trim())return <div className={styles.widgetLibraryEmpty}><p>No widgets match “{query.trim()}” in this filter. Try a different search or choose All.</p>{onClear?<button type="button" onClick={onClear}>Clear search</button>:null}</div>;
 return <p className={styles.widgetLibraryEmpty} role="status">{view==="available"?"Everything available is already on your dashboard. Choose Added or All to review, resize or remove widgets.":view==="added"?"You haven't added any optional widgets yet. Choose Available to explore them.":"No widgets in this category."}</p>;
}
