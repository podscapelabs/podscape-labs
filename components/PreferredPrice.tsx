"use client";
import {useEffect,useState} from "react";
import {readCurrency,convertCurrency,formatCurrency,type Currency,type ExchangeRates} from "@/lib/currency";
import {loadExchangeRates} from "@/lib/currency-client";
export function PreferredPrice({scope,amount,currency,original,from=false}:{scope:string;amount:number;currency:Currency;original:string;from?:boolean}){
 const [preferred,setPreferred]=useState<Currency>(currency),[rates,setRates]=useState<ExchangeRates|null>(null);
 useEffect(()=>{const sync=()=>setPreferred(readCurrency(scope));sync();window.addEventListener("podscape-workspace-layout-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("podscape-workspace-layout-changed",sync);window.removeEventListener("storage",sync)}},[scope]);
 useEffect(()=>{let active=true;if(preferred!==currency)void loadExchangeRates().then(q=>{if(active)setRates(q)});return()=>{active=false}},[preferred,currency]);
 const converted=rates&&preferred!==currency?convertCurrency(amount,currency,preferred,rates):null;
 return <span>{converted===null?<>{original} {currency}</>:<>{from?"From ":""}≈ {formatCurrency(converted,preferred)} <small style={{display:"block",fontWeight:400}}>Original: {original} {currency} · FX {rates?.date}</small></>}</span>;
}
