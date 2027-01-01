"use client";
import {useEffect,useState} from "react";
import {WidgetMetric,type WidgetSize} from "./WidgetGrid";
import {readCurrency,convertCurrency,isCurrency,type ExchangeRates} from "@/lib/currency";
import {marketPriceWidgetTitle} from "@/lib/market-widget-label";
import {markets} from "@/lib/market-insights";
type Unit={average_per_pod:number;currency:string;vendors:number;listings:number;confidence:string;scope:string;fxAsOf?:string|null};
export function SpeciesMarketValue({speciesId,scope,organismGroup,size="large"}:{speciesId:string;scope:string;organismGroup?:string;size?:WidgetSize}){
 const [value,setValue]=useState<{unit:Unit;amount:number;currency:string;country:string}|null>(null),[status,setStatus]=useState("Loading prices…");
 useEffect(()=>{let controller:AbortController|undefined;
 const load=async()=>{controller?.abort();const request=new AbortController();controller=request;setValue(null);setStatus("Loading prices…");
 try{const saved=localStorage.getItem("podscape-market-region:"+scope)||"CA";const country=Object.prototype.hasOwnProperty.call(markets,saved)?saved:"CA";const preferred=readCurrency(scope);
 const response=await fetch("/api/market/summary?"+new URLSearchParams({species:speciesId,country,quantity:"10"}),{signal:request.signal,cache:"no-store"});if(!response.ok)throw Error();
 const {unit,valuationStatus}=await response.json() as {unit:Unit|null;valuationStatus?:string};if(request.signal.aborted)return;
 if(valuationStatus==="incomplete_fx"){setStatus("Exchange rates incomplete");return}
 if(!unit||!Number.isFinite(unit.average_per_pod)||!isCurrency(unit.currency)){setStatus("Not enough market data");return}
 let amount=unit.average_per_pod,currency=unit.currency;
 if(currency!==preferred){const response=await fetch("/api/currency/rates",{signal:request.signal});if(response.ok){const rates:ExchangeRates=await response.json();const converted=convertCurrency(amount,currency,preferred,rates);if(converted!==null){amount=converted;currency=preferred}}}
 if(!request.signal.aborted){setValue({unit,amount,currency,country});setStatus("")}
 }catch{if(!request.signal.aborted)setStatus("Pricing temporarily unavailable")}};
 void load();const refresh=()=>void load();window.addEventListener("podscape-market-region-changed",refresh);window.addEventListener("podscape-workspace-layout-changed",refresh);window.addEventListener("storage",refresh);return()=>{controller?.abort();window.removeEventListener("podscape-market-region-changed",refresh);window.removeEventListener("podscape-workspace-layout-changed",refresh);window.removeEventListener("storage",refresh)};
 },[speciesId,scope]);
 const money=value?new Intl.NumberFormat(undefined,{style:"currency",currency:value.currency,currencyDisplay:"code",maximumFractionDigits:4}).format(value.amount):"—";
 return <WidgetMetric title={marketPriceWidgetTitle(organismGroup)} icon="market" metrics={[{label:value?"Average market price":status,value:money},...(value&&size==="large"?[{label:"Vendors",value:value.unit.vendors}]:[])]} note={size==="large"&&value?value.unit.listings+" offers · "+value.unit.confidence+" confidence · "+(value.unit.scope==="local"?value.country:"Global evidence")+(value.unit.fxAsOf?" · FX "+value.unit.fxAsOf:""):value?.unit.fxAsOf?"FX "+value.unit.fxAsOf:undefined}>{size==="large"&&value?<p>Vendor-balanced average of estimated retail asking prices; not a completed sale price.</p>:null}</WidgetMetric>
}
