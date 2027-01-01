"use client";
import Link from "next/link";
import {managerCollectionHref} from "@/lib/manager-views";
import {useEffect,useMemo,useState} from "react";
import {currencies,convertCurrency,formatCurrency,isCurrency,readCurrency,currencyStorageKey,type Currency,type ExchangeRates} from "@/lib/currency";
import {loadMarketUnit,MarketFxUnavailableError} from "@/lib/market-client";
import {loadExchangeRates} from "@/lib/currency-client";
import {marketPopulation} from "@/lib/market-population";
import {markets} from "@/lib/market-insights";
import styles from "./MarketPricing.module.css";
import {PortalMedia} from "./PortalMedia";
import {WidgetMetric} from "./WidgetGrid";
import type {Enclosure} from "@/lib/keeper";

export function CollectionMarketValue({bins,size,scope="guest",mode="value",names={},images={},onBrowseSpecies,title="Market Collection Value"}:{bins:Enclosure[];size:string;scope?:string;mode?:"value"|"coverage"|"leaders"|"evidence";names?:Record<string,string>;images?:Record<string,string|null>;title?:string;onBrowseSpecies?:(id:string)=>void}){
 const [country,setCountry]=useState("CA"),[result,setResult]=useState<{value:number;covered:number;total:number;currency:string;failed:number;fxBlocked:number;fxAsOf:string|null;rows:{id:string;count:number;value:number;vendors:number;listings:number;low?:number;high?:number;scope?:string;confidence?:string}[]}|null>(null);
 useEffect(()=>{const sync=()=>{try{const saved=localStorage.getItem("podscape-market-region:"+scope);setCountry(saved&&Object.hasOwn(markets,saved)?saved:"CA")}catch{}};sync();window.addEventListener("storage",sync);window.addEventListener("podscape-market-region-changed",sync);return()=>{window.removeEventListener("storage",sync);window.removeEventListener("podscape-market-region-changed",sync)}},[scope]);
 const [preferred,setPreferred]=useState<Currency>("CAD"),[rates,setRates]=useState<ExchangeRates|null>(null);
 useEffect(()=>{const sync=()=>setPreferred(readCurrency(scope));sync();window.addEventListener("podscape-workspace-layout-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("podscape-workspace-layout-changed",sync);window.removeEventListener("storage",sync)}},[scope]);
 useEffect(()=>{let active=true;if(result&&result.currency!==preferred)void loadExchangeRates().then(q=>{if(active)setRates(q)});return()=>{active=false}},[result,preferred]);
 const converted=result&&isCurrency(result.currency)&&rates?convertCurrency(result.value,result.currency,preferred,rates):null;
 const display=result&&isCurrency(result.currency)?converted!==null&&result.currency!==preferred?"≈ "+formatCurrency(converted,preferred):formatCurrency(result.value,result.currency):"Unavailable";
 const population=useMemo(()=>marketPopulation(bins),[bins]);
 const signature=JSON.stringify(population.entries);
 const totalPopulation=population.total;
 useEffect(()=>{const controller=new AbortController();setResult(null);const entries=JSON.parse(signature) as [string,number][];async function load(){let value=0,covered=0,failed=0,fxBlocked=0,fxAsOf:string|null=null,currency="";const rows:{id:string;count:number;value:number;vendors:number;listings:number;low?:number;high?:number;scope?:string;confidence?:string}[]=[];for(let i=0;i<entries.length;i+=6){await Promise.all(entries.slice(i,i+6).map(async ([id,count])=>{try{const unit=await loadMarketUnit(country,id,count);if(controller.signal.aborted)return;if(unit && unit.currency===markets[country as keyof typeof markets] && Number(unit.unit_price)>0){value+=count*Number(unit.unit_price);covered+=count;currency=unit.currency;if(unit.fxAsOf&&(!fxAsOf||unit.fxAsOf<fxAsOf))fxAsOf=unit.fxAsOf;rows.push({id,count,value:count*Number(unit.unit_price),vendors:Number(unit.vendors)||0,listings:Number(unit.listings)||0,low:unit.low,high:unit.high,scope:unit.scope,confidence:unit.confidence})}}catch(error){failed++;if(error instanceof MarketFxUnavailableError)fxBlocked++}}));if(controller.signal.aborted)return}if(!controller.signal.aborted)setResult({value,covered,total:totalPopulation,currency,failed,fxBlocked,fxAsOf,rows})}void load();return()=>controller.abort()},[signature,country,totalPopulation]);
 const fxNote=result?.fxBlocked?"Pricing paused · exchange rates incomplete":result?.fxAsOf?"FX as of "+result.fxAsOf:undefined;
 const coverage=result&&result.total?Math.round(100*result.covered/result.total):null;
 const money=(value:number)=>{if(!result||!isCurrency(result.currency))return "—";const v=rates?convertCurrency(value,result.currency,preferred,rates):null;return v!==null&&result.currency!==preferred?"≈ "+formatCurrency(v,preferred):formatCurrency(value,result.currency)};
 const rangeRows=result?.rows.filter(r=>typeof r.low==="number"&&typeof r.high==="number")||[];
 const range=rangeRows.length&&rangeRows.length===result?.rows.length?money(rangeRows.reduce((n,r)=>n+r.low!,0))+" – "+money(rangeRows.reduce((n,r)=>n+r.high!,0)):null;
 const marketSelect=<label>Market <select value={country} onChange={e=>{setCountry(e.target.value);try{localStorage.setItem("podscape-market-region:"+scope,e.target.value);window.dispatchEvent(new Event("podscape-market-region-changed"))}catch{}}}>{Object.keys(markets).map(id=><option key={id} value={id}>{new Intl.DisplayNames(["en"],{type:"region"}).of(id)}</option>)}</select></label>;
 if(mode==="leaders"){
  const leaders=[...(result?.fxBlocked?[]:result?.rows||[])].sort((a,b)=>b.value-a.value);
  const renderLeader=(row:typeof leaders[number],primary:boolean)=>{
   const matching=bins.filter(bin=>bin.speciesId===row.id&&!bin.isArchived);
   const href=matching.length===1?"/keeper/"+encodeURIComponent(matching[0].id):managerCollectionHref({species:row.id,view:"active"})+"#colonies";
   return <Link key={row.id} href={href} onNavigate={matching.length>1&&onBrowseSpecies?event=>{
    event.preventDefault();
    onBrowseSpecies(row.id);
   }:undefined} className={styles.leaderCard} data-size={primary?size:"medium"}>
    <div className={styles.leaderImage}><PortalMedia src={images[row.id]} kind="species" icon="leaf"/></div>
    <div className={styles.leaderCopy}><strong>{names[row.id]||"Species"}</strong><b>{money(row.value)}</b>
     {primary&&size==="large"?<small>{row.count.toLocaleString("en-CA")} recorded · {money(row.value/row.count)} per individual</small>:null}
    </div>
   </Link>;
  };
  return <WidgetMetric title="Most Valuable Species" icon="jar" metrics={[]} note={fxNote}>
   {leaders.length?<div>{renderLeader(leaders[0],true)}</div>:<small>{result?.fxBlocked?"Waiting for exchange rates":result?"No verified pricing available":"Loading…"}</small>}
   {size==="large"?<><div className={styles.marketFields}>{marketSelect}</div>{leaders.slice(1,5).map(row=><div key={row.id}>{renderLeader(row,false)}</div>)}<small>Retail estimates using regional or global evidence, not guaranteed sale prices.</small></>:null}
  </WidgetMetric>;
 }
 if(mode!=="value"){const rows=result?.rows||[];const title=mode==="coverage"?"Market Pricing Coverage":"Market Evidence";return <WidgetMetric title={title} icon="jar" note={fxNote} metrics={mode==="coverage"?[{label:"Population priced",value:result?coverage===null?"No population":coverage+"%":"Loading…"},...(size==="small"?[]:[{label:"Individuals priced",value:result?result.covered+" / "+result.total:"—"}])]:[{label:"Priced species with 3+ sellers",value:result?rows.filter(r=>r.vendors>=3).length+" / "+rows.length:"Loading…"},...(size==="small"?[]:[{label:"Listing observations",value:result?rows.reduce((n,r)=>n+r.listings,0):"—"}])]}>{size!=="small"?<div className={styles.marketFields}>{marketSelect}</div>:null}{size==="large"?<small>Retail estimates using regional or global evidence, not guaranteed sale prices. {result?.failed?"Some requests failed; coverage may be incomplete.":""} {mode==="evidence"?"Seller counts are evaluated per species, not unique across the collection.":""}</small>:null}</WidgetMetric>}
 return <WidgetMetric title={title} icon="jar" note={fxNote} metrics={[{label:result?.fxBlocked?"Exchange rates pending":result&&result.covered<result.total?"Partial estimate":"Preliminary estimate",value:result?result.fxBlocked?"—":result.covered?display:result.total===0?"No recorded population":"Unavailable":"Loading…"},...(size!=="large"?[]:[{label:"Population covered",value:result?result.covered+" / "+result.total:"—"}])]}>{size==="large"&&<><div className={styles.marketFields}>{marketSelect}<label>Display currency <select value={preferred} onChange={e=>{if(isCurrency(e.target.value)){try{localStorage.setItem(currencyStorageKey(scope),e.target.value);setPreferred(e.target.value);window.dispatchEvent(new CustomEvent("podscape-workspace-layout-changed",{detail:{area:"currency",userId:scope}}))}catch{}}}}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label></div>{range&&!result?.fxBlocked?<p>Estimated range: {range}</p>:null}{result?.rows.length?<small>{result.rows.filter(r=>r.scope==="global").length} of {result.rows.length} priced species use global evidence.</small>:null}<small>{result&&result.currency!==preferred?(converted!==null?`Original: ${result.currency} ${result.value.toFixed(2)} · FX ${rates?.date}. `:"Conversion unavailable; original currency shown. "):""}{result?result.covered+" of "+result.total+" recorded individuals priced. ":""}Population × estimated per-pod rate. Vendor-balanced estimates may use global evidence when regional coverage is sparse. {result?.failed?"Some prices could not be loaded.":""}</small></>}</WidgetMetric>
}
