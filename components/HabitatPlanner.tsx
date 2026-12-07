"use client";
import Link from "next/link";
import {useState} from "react";
import type {SpeciesRecord} from "@/data/species";
import {IndexSpeciesPicker} from "./QuickIndexLookup";
import {SubstrateCalculatorWidget} from "./InteractiveWidgets";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import type {WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";

type Mode="substrate"|"humidity"|"gradient"|"all";
function percent(value:string|undefined){return value && /^(100|[1-9]?\d)$/.test(value.trim())?Number(value):null;}
function Results({species,mode}:{species:SpeciesRecord;mode:Mode}){
 const [reading,setReading]=useState("");
 const [length,setLength]=useState("");
 const min=percent(species.humidityMin),max=percent(species.humidityMax),coverage=percent(species.moistZoneCoverage);
 const valid=min!==null&&max!==null&&min<=max;
 const measured=reading.trim()!==""&&Number.isFinite(Number(reading))&&Number(reading)>=0&&Number(reading)<=100;
 const width=Number(length);
 return <>
 {(mode==="humidity"||mode==="all")&&<div className={styles.body}><strong>Air humidity</strong><strong className={styles.result}>{valid?min+"–"+max+"% RH":"Not established"}</strong><label>Measured humidity (%)<input type="number" min="0" max="100" value={reading} onChange={e=>setReading(e.target.value)}/></label>{valid&&measured&&<small>{Number(reading)<min!?"Below target":Number(reading)>max!?"Above target":"Within target"}</small>}</div>}
 {(mode==="gradient"||mode==="all")&&<div className={styles.body}><strong>Moist-area coverage</strong><strong className={styles.result}>{coverage===null?"Not established":coverage+"%"}</strong>{coverage!==null&&<><div role="img" aria-label={coverage+" percent moist area"} style={{display:"flex",height:12,border:"1px solid currentColor",borderRadius:6,overflow:"hidden"}}><span style={{width:coverage+"%",background:"currentColor",opacity:.65}}/></div><label>Inside length (cm)<input type="number" min="0" value={length} onChange={e=>setLength(e.target.value)}/></label>{width>0&&Number.isFinite(width)&&<small>Moist: {(width*coverage/100).toFixed(1)} cm · Remaining: {(width*(100-coverage)/100).toFixed(1)} cm</small>}</>}</div>}
 {mode==="all"&&species.organismGroup!=="springtail"&&<div className={styles.body}><strong>Feeding essentials</strong><small>Leaf litter · Decaying wood · Protein · Calcium</small></div>}
 <Link href={"/ledger/"+species.slug}>Species profile →</Link>
 </>;
}
export function HabitatPlanner({records,mode="all",size="large"}:{records:SpeciesRecord[];mode?:Mode;size?:WidgetSize}){
 const title={all:"Run All Calculators",substrate:"Substrate Calculator",humidity:"Humidity Calculator",gradient:"Gradient Calculator"}[mode];
 const [expanded,setExpanded]=useState(false);
 return <section className={styles.panel} data-tool-size={size} aria-label={title}><header><h2>{title}</h2><PodscapeLineIcon name="jar"/></header>
 {size!=="large"&&!expanded?<button type="button" onClick={()=>setExpanded(true)}>Open calculator</button>:<><IndexSpeciesPicker records={records}>{species=><>
 {(mode==="all"||mode==="substrate")&&<SubstrateCalculatorWidget indexDepth={species?.substrateDepth??null} size={size}/>}
 {species?<Results key={species.id} species={species} mode={mode}/>:mode!=="substrate"?<small>Select a species for Index-based targets.</small>:null}
 </>}</IndexSpeciesPicker>{size!=="large"&&<button type="button" onClick={()=>setExpanded(false)}>Done</button>}</>}
 </section>;
}
