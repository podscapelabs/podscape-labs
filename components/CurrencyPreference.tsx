"use client";
import {useEffect,useState} from "react";
import {currencies,currencyStorageKey,isCurrency,readCurrency,type Currency} from "@/lib/currency";
export function CurrencyPreference({scope}:{scope:string}){
 const [value,setValue]=useState<Currency>("CAD"),[notice,setNotice]=useState("");
 useEffect(()=>{const sync=()=>setValue(readCurrency(scope));sync();window.addEventListener("podscape-workspace-layout-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("podscape-workspace-layout-changed",sync);window.removeEventListener("storage",sync)}},[scope]);
 return <div style={{display:"grid",gap:8}}><label htmlFor="preferred-currency">Preferred currency</label><select id="preferred-currency" value={value} onChange={e=>{const next=e.target.value;if(!isCurrency(next))return;try{localStorage.setItem(currencyStorageKey(scope),next);setValue(next);setNotice("");window.dispatchEvent(new CustomEvent("podscape-workspace-layout-changed",{detail:{area:"currency",userId:scope}}))}catch{setNotice("Preference could not be saved.")}}}>{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select><small>Converted amounts are estimates. Original listing currencies are preserved.</small>{notice?<small role="status">{notice}</small>:null}</div>
}

export function UnitPreferences({scope}:{scope:string}){
 const fields=[{label:"Measurements",key:"podscape-substrate-unit-v1",options:[["metric","Metric (cm, L)"],["imperial","Imperial (in, US qt)"]]},{label:"Temperature",key:"podscape-temperature-unit-v1:"+scope,options:[["C","Celsius"],["F","Fahrenheit"]]},{label:"Weight",key:"podscape-weight-unit-v1:"+scope,options:[["g","Grams"],["oz","Ounces"]]}];
 const [values,setValues]=useState<Record<string,string>>({}),[notice,setNotice]=useState("");
 useEffect(()=>{const load=()=>{try{setValues(Object.fromEntries(fields.map(f=>[f.key,localStorage.getItem(f.key)||f.options[0][0]])))}catch{}};load();window.addEventListener("storage",load);window.addEventListener("podscape-substrate-unit-v1",load);return()=>{window.removeEventListener("storage",load);window.removeEventListener("podscape-substrate-unit-v1",load)}},[scope]);
 return <div style={{display:"grid",gap:12}}>{fields.map(f=><label key={f.key} style={{display:"grid",gap:6}}>{f.label}<select value={values[f.key]||f.options[0][0]} onChange={e=>{const next=e.target.value;try{localStorage.setItem(f.key,next);setValues(prev=>({...prev,[f.key]:next}));window.dispatchEvent(new CustomEvent(f.key,{detail:next}));window.dispatchEvent(new CustomEvent("podscape-workspace-layout-changed",{detail:{area:"units",userId:scope}}));setNotice("")}catch{setNotice("Preference could not be saved.")}}}>{f.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}<small>Unit preferences are saved locally and included in account preference synchronization.</small>{notice?<small role="status">{notice}</small>:null}</div>
}
