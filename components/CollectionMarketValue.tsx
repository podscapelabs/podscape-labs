"use client";
import {useEffect,useMemo,useState} from "react";
import styles from "./MarketPricing.module.css";
import {WidgetMetric} from "./WidgetGrid";
import type {Enclosure} from "@/lib/keeper";

export function CollectionMarketValue({bins,size}:{bins:Enclosure[];size:string}){
 const [country,setCountry]=useState("CA"),[result,setResult]=useState<{value:number;covered:number;total:number;currency:string;failed:number}|null>(null);
 const populations=useMemo(()=>{const m=new Map<string,number>();for(const b of bins)if(b.speciesId&&b.quantity>0)m.set(b.speciesId,(m.get(b.speciesId)||0)+b.quantity);return Array.from(m)},[bins]);
 const signature=JSON.stringify(populations);
 useEffect(()=>{const controller=new AbortController();setResult(null);const entries=JSON.parse(signature) as [string,number][];async function load(){let value=0,covered=0,failed=0,currency="";for(let i=0;i<entries.length;i+=6){await Promise.all(entries.slice(i,i+6).map(async ([id,count])=>{try{const r=await fetch("/api/market/summary?country="+country+"&species="+encodeURIComponent(id),{signal:controller.signal});if(!r.ok)throw Error();const d=await r.json();const unit=d.unit;if(unit && Number(unit.unit_price)>0){value+=count*Number(unit.unit_price);covered+=count;currency=unit.currency}}catch{failed++}}));if(controller.signal.aborted)return}if(!controller.signal.aborted)setResult({value,covered,total:entries.reduce((n,e)=>n+e[1],0),currency,failed})}void load();return()=>controller.abort()},[signature,country]);
 return <div className={styles.widget}><WidgetMetric title="Market Collection Value" icon="jar" metrics={[{label:"Preliminary estimate",value:result?result.covered?result.currency+" "+result.value.toFixed(2):result.total===0?"No recorded population":"Unavailable":"Loading…"},...(size!=="large"?[]:[{label:"Population covered",value:result?result.covered+" / "+result.total:"—"}])]} />{size==="large"&&<><label>Market <select value={country} onChange={e=>setCountry(e.target.value)}>{Object.entries({CA:"Canada",US:"United States",GB:"United Kingdom",DE:"Germany",FR:"France",NL:"Netherlands",ES:"Spain",IT:"Italy",PH:"Philippines",TH:"Thailand",JP:"Japan",SG:"Singapore",AU:"Australia",MY:"Malaysia"}).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><small>{result?result.covered+" of "+result.total+" recorded individuals priced. ":""}Population × regional per-pod rate. Each seller contributes one average per-pod price. {result?.failed?"Some prices could not be loaded.":""}</small></>}</div>
}
