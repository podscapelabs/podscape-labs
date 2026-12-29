"use client";
import {useMemo,useState,useTransition,type FormEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {PortalMedia} from "@/components/PortalMedia";
import {matchesColonySearch} from "@/lib/colony-search";
import {nextBinName} from "@/lib/bin-setup";
import {createEnclosure,createEnclosureBatch} from "@/app/keeper/actions";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import styles from "./page.module.css";

type SpeciesOption={id:string;name:string;scientific:string;existingNames?:string[];image?:string;focalX?:number;focalY?:number};
type Mode="single"|"multiple";
const MAX_BINS=20;
function proposeNames(species:SpeciesOption,count:number){
 const reserved=[...(species.existingNames||[])];
 const result:string[]=[];
 for(let i=0;i<count;i++){
  const next=nextBinName(species.name,reserved);
  reserved.push(next);
  result.push(next);
 }
 return result;
}
export function NewBinForm({species,initialSpeciesId,embedded=false,onCreated}:{species:SpeciesOption[];initialSpeciesId?:string;embedded?:boolean;onCreated?:(ids:string[])=>void}){
 const router=useRouter();
 const initial=species.find(item=>item.id===initialSpeciesId);
 const [selected,setSelected]=useState(initial?.id||"");
 const [search,setSearch]=useState(initial?.name||"");
 const [showOptions,setShowOptions]=useState(false);
 const [mode,setMode]=useState<Mode>("single");
 const [quantity,setQuantity]=useState(2);
 const [startingPopulation,setStartingPopulation]=useState("");
 const [customName,setCustomName]=useState("");
 const [label,setLabel]=useState("");
 const [error,setError]=useState("");
 const [pending,start]=useTransition();
 const current=species.find(item=>item.id===selected);
 const matches=useMemo(()=>{
  const needle=search.trim().toLowerCase();
  return species.filter(item=>matchesColonySearch(needle,[item.name,item.scientific])).slice(0,12);
 },[species,search]);
 const generated=current?proposeNames(current,mode==="single"?1:quantity):[];
 const singleName=customName.trim()||generated[0]||"";
 const names=mode==="single"?[singleName]:generated;
 const select=(option:SpeciesOption)=>{
  setSelected(option.id);setSearch(option.name);setShowOptions(false);setCustomName("");setError("");
 };
 const submit=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(pending)return;
  if(!current){setError("Choose a species before creating your bins.");return;}
  if(mode==="multiple"&&(quantity<2||quantity>MAX_BINS)){setError("Choose between 2 and 20 bins.");return;}
  if(names.some(name=>!name.trim()||name.length>80)){setError("Review your bin names.");return;}
  setError("");
  start(async()=>{
   try{
    if(mode==="multiple"){
     const result=await createEnclosureBatch({speciesId:current.id,names,label:label.trim()});
     if(result.success){if(embedded){onCreated?.([]);router.refresh();}else{router.push("/keeper/collection?view=active&created="+quantity);router.refresh();}}
     else setError(result.error||"Couldn't create these bins.");
    }else{
     const result=await createEnclosure({speciesId:current.id,name:singleName,label:label.trim(),quantity:startingPopulation===""?undefined:Number(startingPopulation)});
     if(result.success&&result.id){if(embedded){onCreated?.([result.id]);router.refresh();}else{router.push("/keeper/"+result.id+"?created=1");router.refresh();}}
     else setError(result.error||"Couldn't create this bin.");
    }
   }catch{setError("Connection interrupted. Check My Colonies before trying again.");}
  });
 };
 const dirty=selected!==(initial?.id||"")||mode!=="single"||quantity!==2||Boolean(startingPopulation||customName.trim()||label.trim());
 return <form data-ps-inline-panel={!embedded?true:undefined} data-dirty={!embedded&&dirty?"true":undefined} data-saving={!embedded&&pending?"true":undefined} className={`${styles.form} ${embedded?styles.embeddedForm:""}`} onSubmit={submit}>
  {!embedded?<h2 className={styles.sectionTitle}>Species</h2>:null}
  <div className={styles.searchPicker}>
   {current&&!showOptions?null:<><label htmlFor="new-bin-species-search" className={styles.fieldTitle}>Find a species</label>
   <div className={styles.searchControl}>
    <PodscapeLineIcon name="search"/>
    <input id="new-bin-species-search" type="search" autoComplete="off" spellCheck={false} value={search}
      placeholder="Search common or scientific name…"
      aria-controls="new-bin-species-results"
      onFocus={()=>setShowOptions(true)}
      onChange={event=>{setSearch(event.target.value);setSelected("");setShowOptions(true);setCustomName("");}}
      onKeyDown={event=>{if(event.key==="Escape")setShowOptions(false);if(event.key==="Enter"&&showOptions&&matches.length){event.preventDefault();select(matches[0]);}}}
      disabled={pending}/>
    {search?<button type="button" className={styles.clearSearch} aria-label="Clear species search" onClick={()=>{setSearch("");setSelected("");setShowOptions(true)}}><PodscapeLineIcon name="close"/></button>:null}
   </div>
   {showOptions?<div className={styles.searchResults} id="new-bin-species-results" role="group" aria-label="Species search results">
    {matches.length?matches.map(item=><button type="button" key={item.id} onClick={()=>select(item)} disabled={pending} className={styles.speciesOption}>
      <span className={styles.speciesPhoto}><PortalMedia src={item.image} kind="species" icon="leaf" focalX={item.focalX??50} focalY={item.focalY??50}/></span><span className={styles.speciesText}><strong>{item.name}</strong><small>{item.scientific}</small></span>
      {item.id===selected?<PodscapeLineIcon name="check"/>:null}
    </button>):<p>No species match your search. Try a genus or common name.</p>}
    {species.length>12&&!search.trim()?<small className={styles.searchTip}>Start typing to find more species.</small>:null}
   </div>:null}</>}
   {current&&!showOptions?<div className={styles.chosenSpecies}><span className={styles.speciesPhoto}><PortalMedia src={current.image} kind="species" icon="leaf" focalX={current.focalX??50} focalY={current.focalY??50}/></span><span className={styles.speciesText}><strong>{current.name}</strong><small>{current.scientific}</small></span><button data-ps-action="secondary" type="button" disabled={pending} onClick={()=>{setSearch("");setShowOptions(true)}}>Change</button></div>:null}
  </div>
  {!embedded&&!current?<p className={styles.helper}>Can&apos;t find it? <Link href="/ledger">Explore the Index →</Link></p>:null}

  {!embedded?<div className={styles.separator}/>:null}
  {!embedded?<h2 className={styles.sectionTitle}>Bin details</h2>:null}
  <div className={styles.modePicker} role="group" aria-label="Creation mode">
   <button type="button" disabled={pending} aria-pressed={mode==="single"} onClick={()=>{setMode("single");setError("");}}><PodscapeLineIcon name="jar"/><strong>Single bin</strong></button>
   <button type="button" disabled={pending} aria-pressed={mode==="multiple"} onClick={()=>{setMode("multiple");setError("");}}><PodscapeLineIcon name="grid"/><strong>Multiple bins</strong></button>
  </div>
  {mode==="multiple"?<label className={styles.field}>Number of bins <small>2–20 bins of the same species</small>
    <input type="number" min={2} max={MAX_BINS} step={1} value={quantity} onChange={event=>setQuantity(Math.min(MAX_BINS,Math.max(2,Math.floor(Number(event.target.value)||2))))} disabled={pending}/>
   </label>:<label className={styles.field}>Bin name <small>Generated automatically if left blank</small>
    <input maxLength={80} value={customName} onChange={event=>setCustomName(event.target.value)} disabled={pending} placeholder={generated[0]||"Choose a species first"} autoComplete="off"/>
   </label>}
  {mode==="single"?<label className={styles.field}>Starting population <small>Optional</small>
   <input type="number" min={0} max={99999} step={1} value={startingPopulation} onChange={event=>setStartingPopulation(event.target.value)} disabled={pending}/>
  </label>:null}
  <label className={styles.field}>Location <small>{mode==="multiple"?"Optional · Applied to every new bin":"Optional"}</small>
   <input maxLength={70} value={label} onChange={event=>setLabel(event.target.value)} disabled={pending} placeholder="Rack A · Shelf 2"/>
  </label>
  {current&&mode==="multiple"?<div className={styles.preview}><strong>Bins ready to create</strong><ul>{names.map((name,index)=><li key={index}><PodscapeLineIcon name="jar"/><span>{name}</span></li>)}</ul>{mode==="multiple"?<small>You can rename each enclosure after creating it.</small>:null}</div>:null}
  {error?<p className={styles.error} role="alert">{error}</p>:null}
  <button data-ps-action="primary" type="submit" className={styles.submit} disabled={pending||!current||names.length===0}>{pending?"Creating…":mode==="multiple"?"Create "+quantity+" bins →":"Create bin →"}</button>
  <p className={styles.helper}>Creating a bin also saves its species in My Collection.</p>
 </form>;
}
