"use client";
import {useEffect,useState} from "react";
import {currencies,currencyStorageKey,isCurrency,readCurrency,type Currency} from "@/lib/currency";
export function CurrencyPreference({scope}:{scope:string}){
 const [value,setValue]=useState<Currency>("CAD"),[notice,setNotice]=useState("");
 useEffect(()=>{const sync=()=>setValue(readCurrency(scope));sync();window.addEventListener("podscape-workspace-layout-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("podscape-workspace-layout-changed",sync);window.removeEventListener("storage",sync)}},[scope]);
 return <div style={{display:"grid",gap:8}}><label htmlFor="preferred-currency">Preferred currency</label><select id="preferred-currency" value={value} onChange={e=>{const next=e.target.value;if(!isCurrency(next))return;try{localStorage.setItem(currencyStorageKey(scope),next);setValue(next);setNotice("");window.dispatchEvent(new CustomEvent("podscape-workspace-layout-changed",{detail:{area:"currency",userId:scope}}))}catch{setNotice("Preference could not be saved.")}}}>{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select><small>Converted amounts are estimates. Original listing currencies are preserved.</small>{notice?<small role="status">{notice}</small>:null}</div>
}
