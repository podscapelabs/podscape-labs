"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {speciesDisplayName,speciesOrganismGroup,type SpeciesRecord} from "@/data/species";
import {IndexSpeciesPicker} from "./QuickIndexLookup";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import {substrateLitres,substrateResult,indexDepths,dimensionDisplay,type SubstrateUnit} from "@/lib/substrate-calculator";
import type {WidgetSize} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import h from "./HabitatPlanner.module.css";
type Mode="substrate"|"humidity"|"gradient"|"all"|"feeding";
type Setup={speciesId:string;length:string;width:string;depth:string;reading:string;unit:SubstrateUnit};
type Store={setups:Record<string,Setup>;links:Partial<Record<Mode,string>>};
const blank:Setup={speciesId:"",length:"",width:"",depth:"",reading:"",unit:"metric"};
const initial:Store={setups:{Shared:blank},links:{}};
const eventName="podscape-habitat-change";
function load(key:string):Store{try{const raw=JSON.parse(localStorage.getItem(key)||"null");return raw?.setups?.Shared&&raw?.links?raw:initial}catch{return initial}}
function percent(value:string|undefined){return value&&/^(100|[1-9]?\d)$/.test(value.trim())?Number(value):null}
const titles={all:"Habitat Overview",substrate:"Substrate Calculator",humidity:"Humidity Calculator",gradient:"Moisture Guide",feeding:"Feeding Reference"};
export function HabitatPlanner({records,mode="all",size="large",scope="local"}:{records:SpeciesRecord[];mode?:Mode;size?:WidgetSize;scope?:string}){
 const legacyKey="podscape-habitat-v2:"+scope;
 const key="podscape-habitat-independent-v1:"+scope+":"+mode;
 const [store,setStore]=useState<Store>(initial);
 const [draft,setDraft]=useState<Setup|null>(null);
 const [error,setError]=useState("");
 useEffect(()=>{const refresh=()=>{const current=load(key);try{if(!localStorage.getItem(key)){const old=load(legacyKey);const prior=old.setups[old.links[mode]||"Shared"]||blank;setStore({setups:{Shared:prior},links:{}});return}}catch{}setStore(current)};refresh();window.addEventListener(eventName,refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener(eventName,refresh);window.removeEventListener("storage",refresh)}},[key,legacyKey,mode]);
 const setup=store.setups.Shared||blank;
 const species=records.find(r=>r.id===setup.speciesId);
 const min=percent(species?.humidityMin),max=percent(species?.humidityMax),coverage=percent(species?.moistZoneCoverage);
 const humidity=min!==null&&max!==null&&min<=max?min+"–"+max+"%":"—";
 const calculation=mode==="substrate" && draft ? draft : setup;
 const indexDepth=records.find(record=>record.id===calculation.speciesId)?.substrateDepth||"";
 const dimensions=[calculation.length,calculation.width].map(text=>({text,unit:calculation.unit}));
 const depths=calculation.depth.trim()?[{text:calculation.depth,unit:calculation.unit}]:indexDepths(indexDepth);
 const volumes=depths.map(depth=>substrateLitres([...dimensions,depth])).filter((v):v is number=>v!==null);
 const volume=volumes.length?volumes.map(v=>substrateResult(v,calculation.unit)).join(" – "):"—";
 const reading=percent(setup.reading);
 const length=Number(setup.length);
 const validLength=Number.isFinite(length)&&length>0&&length<=(setup.unit==="metric"?1000:1000/2.54);
 const unitLabel=setup.unit==="metric"?"cm":"in";
 const foods=["Leaf litter","Decaying wood","Protein","Calcium"];
 const isIsopod=species&&speciesOrganismGroup(species)==="isopod";
 const open=()=>{setError("");setDraft({...setup})};
 const save=()=>{if(!draft)return;const next:Store={setups:{Shared:draft},links:{}};try{localStorage.setItem(key,JSON.stringify(next))}catch{setError("Could not save settings on this device.");return}setStore(next);setDraft(null);window.dispatchEvent(new Event(eventName))};
 const metric=(label:string,value:string)=><div className={h.metric}><small>{label}</small><strong>{value}</strong></div>;
 const gradient=coverage!==null&&<><div className={h.gradient} role="img" aria-label={coverage+"% moist area"}><span style={{width:(100-coverage)+"%"}}/><span style={{width:coverage+"%"}}/></div>{mode!=="gradient"&&size!=="small"&&validLength&&<div className={h.ends}><small>{(length*(100-coverage)/100).toFixed(1)} {unitLabel} dry</small><small>{(length*coverage/100).toFixed(1)} {unitLabel} moist</small></div>}</>;
 return <section className={styles.panel+" "+h.widget} data-tool-size={size} aria-label={titles[mode]}>
 <header><h2>{titles[mode]}</h2><PodscapeLineIcon name={mode==="humidity"||mode==="gradient"?"droplet":mode==="feeding"?"leaf":"jar"}/></header>
 <div className={h.summary}>
 {mode==="all"?<div className={h.metrics}>{metric("Substrate",volume)}{metric("Humidity",humidity)}{metric("Moist area",coverage===null?"—":coverage+"%")}</div>:mode==="feeding"?isIsopod?<div className={h.food}>{foods.map(food=><span key={food}>✓ {food}</span>)}</div>:<small>{species?"See species profile for diet.":"Select an isopod."}</small>:<><strong className={h.value}>{mode==="substrate"?volume:mode==="humidity"?humidity:coverage===null?"—":coverage+"% moist"}</strong>{mode==="substrate"&&size!=="small"&&<small>{setup.length&&setup.width?setup.length+" × "+setup.width+" "+unitLabel:"Set enclosure dimensions"}{setup.depth?" · "+setup.depth+" "+unitLabel+" deep":species?.substrateDepth?" · "+species.substrateDepth:""}</small>}{mode==="humidity"&&reading!==null&&<small>{reading}% measured{min!==null&&max!==null&&min<=max?" · "+(reading<min?"Below target":reading>max?"Above target":"Within target"):""}</small>}</>}
 {(mode==="gradient"||mode==="all"&&size==="large")&&gradient}{mode==="gradient"&&size!=="small"&&<small>{humidity==="—"?"Humidity target unavailable":"Index humidity: "+humidity}</small>}
 </div>
 <div className={h.footer}><small>{species?speciesDisplayName(species):"No species selected"}</small><button type="button" onClick={open} aria-label={"Configure "+titles[mode]}>{species||setup.length?"Edit":"Set up"}</button></div>
 {size==="large"&&species&&<Link href={"/ledger/"+species.slug}>Species profile →</Link>}
 {draft&&<PodscapeInfoDialog title={titles[mode]} eyebrow="Keeper tools" icon="jar" onClose={()=>setDraft(null)}>
 <div className={h.editor}><label>Species</label><IndexSpeciesPicker records={records} initialId={draft.speciesId} onSelect={record=>setDraft(prev=>prev?{...prev,speciesId:record?.id||"",depth:mode==="substrate"?"":prev.depth}:prev)}>{()=>null}</IndexSpeciesPicker>
 {mode==="substrate"&&<><label>Units<select value={draft.unit} onChange={e=>{const unit=e.target.value as SubstrateUnit;setDraft({...draft,unit,length:dimensionDisplay({text:draft.length,unit:draft.unit},unit),width:dimensionDisplay({text:draft.width,unit:draft.unit},unit),depth:dimensionDisplay({text:draft.depth,unit:draft.unit},unit)})}}><option value="metric">Centimetres / litres</option><option value="imperial">Inches / US quarts</option></select></label>
 <div className={h.inputs}>{(["length","width","depth"] as const).map(field=><label key={field}>{field==="depth"?"Substrate depth":field==="length"?"Inside length":"Inside width"}<input type="number" min="0" step="any" value={draft[field]} placeholder={field==="depth" && indexDepths(indexDepth).length?"Use Index depth":""} onChange={e=>setDraft({...draft,[field]:e.target.value})}/></label>)}</div>
 <small>{indexDepth?"Index depth: "+indexDepth:"Enter your own substrate depth."}</small>
 <output aria-live="polite">Substrate needed: {volume}</output>
 </>}
 {error&&<p role="alert">{error}</p>}
 <button type="button" data-ps-action="primary" onClick={save}>Save settings</button></div>
 </PodscapeInfoDialog>}
 </section>;
}
