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
const titles={all:"Habitat Overview",substrate:"Substrate Calculator",humidity:"Humidity Calculator",gradient:"Gradient Calculator",feeding:"Feeding Essentials"};
export function HabitatPlanner({records,mode="all",size="large",scope="local"}:{records:SpeciesRecord[];mode?:Mode;size?:WidgetSize;scope?:string}){
 const key="podscape-habitat-v2:"+scope;
 const [store,setStore]=useState<Store>(initial);
 const [draft,setDraft]=useState<Setup|null>(null);
 const [target,setTarget]=useState("Shared");
 const [newName,setNewName]=useState("");
 const [error,setError]=useState("");
 useEffect(()=>{const refresh=()=>setStore(load(key));refresh();window.addEventListener(eventName,refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener(eventName,refresh);window.removeEventListener("storage",refresh)}},[key]);
 const selected=store.links[mode]||"Shared",setup=store.setups[selected]||blank;
 const species=records.find(r=>r.id===setup.speciesId);
 const min=percent(species?.humidityMin),max=percent(species?.humidityMax),coverage=percent(species?.moistZoneCoverage);
 const humidity=min!==null&&max!==null&&min<=max?min+"–"+max+"%":"—";
 const dimensions=[setup.length,setup.width].map(text=>({text,unit:setup.unit}));
 const depths=setup.depth.trim()?[{text:setup.depth,unit:setup.unit}]:indexDepths(species?.substrateDepth||"");
 const volumes=depths.map(depth=>substrateLitres([...dimensions,depth])).filter((v):v is number=>v!==null);
 const volume=volumes.length?volumes.map(v=>substrateResult(v,setup.unit)).join(" – "):"—";
 const reading=percent(setup.reading);
 const length=Number(setup.length);
 const validLength=Number.isFinite(length)&&length>0&&length<=(setup.unit==="metric"?1000:1000/2.54);
 const unitLabel=setup.unit==="metric"?"cm":"in";
 const foods=["Leaf litter","Decaying wood","Protein","Calcium"];
 const isIsopod=species&&speciesOrganismGroup(species)==="isopod";
 const open=()=>{setError("");setTarget(selected);setNewName("");setDraft({...setup})};
 const save=()=>{if(!draft)return;const name=target==="__new"?newName.trim():target;if(!name||name==="__new")return;const current=load(key);if(target==="__new"&&Object.hasOwn(current.setups,name))return;const next={setups:{...current.setups,[name]:draft},links:{...current.links,[mode]:name}};try{localStorage.setItem(key,JSON.stringify(next))}catch{setError("Could not save habitat on this device. Please try again.");return}setStore(next);setDraft(null);window.dispatchEvent(new Event(eventName))};
 const metric=(label:string,value:string)=><div className={h.metric}><small>{label}</small><strong>{value}</strong></div>;
 const gradient=coverage!==null&&<><div className={h.gradient} role="img" aria-label={coverage+"% moist area"}><span style={{width:(100-coverage)+"%"}}/><span style={{width:coverage+"%"}}/></div>{size!=="small"&&validLength&&<div className={h.ends}><small>{(length*(100-coverage)/100).toFixed(1)} {unitLabel} dry</small><small>{(length*coverage/100).toFixed(1)} {unitLabel} moist</small></div>}</>;
 return <section className={styles.panel+" "+h.widget} data-tool-size={size} aria-label={titles[mode]}>
 <header><h2>{titles[mode]}</h2><PodscapeLineIcon name={mode==="humidity"||mode==="gradient"?"droplet":mode==="feeding"?"leaf":"jar"}/></header>
 <div className={h.summary}>
 {mode==="all"?<div className={h.metrics}>{metric("Substrate",volume)}{metric("Humidity",humidity)}{metric("Moist area",coverage===null?"—":coverage+"%")}</div>:mode==="feeding"?isIsopod?<div className={h.food}>{foods.map(food=><span key={food}>✓ {food}</span>)}</div>:<small>{species?"See species profile for diet.":"Select an isopod."}</small>:<><strong className={h.value}>{mode==="substrate"?volume:mode==="humidity"?humidity:coverage===null?"—":coverage+"% moist"}</strong>{mode==="substrate"&&size!=="small"&&<small>{setup.length&&setup.width?setup.length+" × "+setup.width+" "+unitLabel:"Set enclosure dimensions"}{setup.depth?" · "+setup.depth+" "+unitLabel+" deep":species?.substrateDepth?" · "+species.substrateDepth:""}</small>}{mode==="humidity"&&reading!==null&&<small>{reading}% measured{min!==null&&max!==null&&min<=max?" · "+(reading<min?"Below target":reading>max?"Above target":"Within target"):""}</small>}</>}
 {(mode==="gradient"||mode==="all"&&size==="large")&&gradient}
 </div>
 <div className={h.footer}><small>{species?speciesDisplayName(species):"No species selected"}{selected!=="Shared"?" · "+selected:""}</small><button type="button" onClick={open} aria-label={"Configure "+titles[mode]}>{species||setup.length?"Edit":"Set up"}</button></div>
 {size==="large"&&species&&<Link href={"/ledger/"+species.slug}>Species profile →</Link>}
 {draft&&<PodscapeInfoDialog title="Habitat setup" eyebrow="Keeper tools" icon="jar" onClose={()=>setDraft(null)}>
 <div className={h.editor}><label>Habitat<select value={target} onChange={e=>{const name=e.target.value;setTarget(name);if(name!=="__new")setDraft({...store.setups[name]})}}>{Object.keys(store.setups).map(name=><option key={name}>{name}</option>)}<option value="__new">New separate habitat</option></select></label>
 {target==="__new"&&<label>Habitat name<input value={newName} maxLength={50} onChange={e=>setNewName(e.target.value)}/></label>}
 <small>Widgets using the same habitat update together on this device.</small>
 <label>Species</label><IndexSpeciesPicker key={target} records={records} initialId={draft.speciesId} onSelect={record=>setDraft(prev=>prev?{...prev,speciesId:record?.id||""}:prev)}>{()=>null}</IndexSpeciesPicker>
 <label>Units<select value={draft.unit} onChange={e=>{const unit=e.target.value as SubstrateUnit;setDraft({...draft,unit,length:dimensionDisplay({text:draft.length,unit:draft.unit},unit),width:dimensionDisplay({text:draft.width,unit:draft.unit},unit),depth:dimensionDisplay({text:draft.depth,unit:draft.unit},unit)})}}><option value="metric">Centimetres / litres</option><option value="imperial">Inches / US quarts</option></select></label>
 <div className={h.inputs}>{(["length","width","depth"] as const).map(field=><label key={field}>{field==="depth"?"Substrate depth":field==="length"?"Inside length":"Inside width"}<input type="number" min="0" step="any" value={draft[field]} placeholder={field==="depth"?"Index depth":""} onChange={e=>setDraft({...draft,[field]:e.target.value})}/></label>)}</div>
 <label>Measured humidity (%)<input type="number" min="0" max="100" value={draft.reading} onChange={e=>setDraft({...draft,reading:e.target.value})}/></label>
 {error&&<p role="alert">{error}</p>}
 <button type="button" data-ps-action="primary" disabled={target==="__new"&&(!newName.trim()||newName.trim()==="__new"||Object.hasOwn(store.setups,newName.trim()))} onClick={save}>Save habitat</button></div>
 </PodscapeInfoDialog>}
 </section>;
}
