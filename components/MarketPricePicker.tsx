"use client";
import styles from "./MarketPricing.module.css";
import {useEffect,useState} from "react";
type Price={quantity:number;average:number;minimum:number;maximum:number;vendors:number;currency:string;confidence:string};
export function MarketPricePicker({speciesId,onApply}:{speciesId:string;onApply:(price:string)=>void}){
 const [rows,setRows]=useState<Price[]>([]),[status,setStatus]=useState(""),[selected,setSelected]=useState(""),[adjust,setAdjust]=useState("0");
 useEffect(()=>{setRows([]);setSelected("");if(!speciesId)return;const controller=new AbortController();setStatus("Loading market evidence…");fetch("/api/market/summary?country=CA&species="+encodeURIComponent(speciesId),{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(controller.signal.aborted)return;setRows(d.prices||[]);setStatus(d.prices?.length?"":"No current market evidence.")}).catch(()=>{if(!controller.signal.aborted)setStatus("Market pricing unavailable.")});return()=>controller.abort()},[speciesId]);
 const row=rows.find(r=>String(r.quantity)===selected),factor=1+Number(adjust)/100,price=row?Number(row.average)*factor:NaN;
 if(!speciesId)return null;
 return <div className={styles.picker}><strong>Market pricing · Experimental</strong><p>{status||"Canadian retail asking prices. Select the exact pack size; applying a price changes only this unsaved variant."}</p>{rows.length>0&&<><label>Market pack size<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose exact pack size</option>{rows.map(r=><option key={r.quantity} value={r.quantity}>{r.quantity} individuals · CAD {Number(r.average).toFixed(2)} · {r.vendors} vendors</option>)}</select></label>{row&&<><p>Range CAD {Number(row.minimum).toFixed(2)}–{Number(row.maximum).toFixed(2)} · {row.confidence} confidence</p><label>Adjustment (%)<input type="number" min="-99" max="1000" value={adjust} onChange={e=>setAdjust(e.target.value)}/></label><button type="button" disabled={!Number.isFinite(price)||price<=0||Number(adjust)<-99||Number(adjust)>1000} onClick={()=>onApply(price.toFixed(2))}>Use market price · CAD {price.toFixed(2)}</button></>}</>}</div>
}
