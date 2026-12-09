"use client";
import {useEffect,useState} from "react";
import {InteractiveWidgetPanel} from "./InteractiveWidgets";
import {WidgetBulletin} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import Link from "next/link";
import {readCurrency,convertCurrency,formatCurrency,type Currency,type ExchangeRates} from "@/lib/currency";
import {loadExchangeRates} from "@/lib/currency-client";
import {addPreviewBundle} from "./ShopPreviewCart";
export type MysteryCandidate={slug:string;title:string;variant:string;priceCents:number;group:"isopod"|"springtail";speciesId:string};
export function MysteryPackWidget({scope,products,size,ownedIds=[]}:{scope:string;products:MysteryCandidate[];size:string;ownedIds?:string[]}){
 const [excludeOwned,setExcludeOwned]=useState(false);
 const [budget,setBudget]=useState(50),[group,setGroup]=useState("both"),[currency,setCurrency]=useState<Currency>("CAD"),[rates,setRates]=useState<ExchangeRates|null>(null),[bundle,setBundle]=useState<MysteryCandidate[]>([]),[notice,setNotice]=useState("");
 useEffect(()=>{const sync=()=>{setCurrency(readCurrency(scope))};sync();window.addEventListener("podscape-workspace-layout-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("podscape-workspace-layout-changed",sync);window.removeEventListener("storage",sync)}},[scope]);
 useEffect(()=>{let active=true;if(currency!=="CAD")void loadExchangeRates().then(q=>{if(active)setRates(q)});return()=>{active=false}},[currency]);
 useEffect(()=>{setBundle([])},[currency,scope]);
 const limit=currency==="CAD"?budget:rates?convertCurrency(budget,currency,"CAD",rates):null;
 const total=bundle.reduce((sum,p)=>sum+p.priceCents,0)/100;
 const displayed=currency==="CAD"?total:rates?convertCurrency(total,"CAD",currency,rates):null;
 function generate(){setNotice("");if(limit===null)return;const pool=products.filter(p=>(group==="both"||p.group===group)&&p.priceCents>0&&(!excludeOwned||!ownedIds.includes(p.speciesId)));for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}let remaining=Math.floor(limit*100);const selected:MysteryCandidate[]=[];for(const p of pool){if(p.priceCents<=remaining&&!selected.some(x=>x.slug===p.slug)){selected.push(p);remaining-=p.priceCents}}setBundle(selected);if(!selected.length)setNotice("No available cultures fit this budget.")}
 function addBundle(){
   const items=bundle.map(p=>({slug:p.slug,title:p.title,variant:p.variant,quantity:1}));
   const ok=addPreviewBundle(scope,items);
   setNotice(ok?"Bundle added to preview cart.":"Cart could not be updated.");
   if(ok)setBundle([]);
 }
 if(size==="small")return <WidgetBulletin title="Mystery Pack" icon="shop" headline="Build a pack within your budget" href="/shop?view=mystery" action="Choose cultures"/>;
 return <InteractiveWidgetPanel title="Mystery Pack" icon="shop" inline={size==="inline"}>
   <div className={styles.packFields}>
     <label>Budget ({currency})<input type="number" min={1} max={100000} value={budget} onChange={e=>{setBudget(Math.max(1,Math.min(100000,Number(e.target.value)||1)));setBundle([])}}/></label>
     <label>Organisms<select value={group} onChange={e=>{setGroup(e.target.value);setBundle([])}}><option value="both">Both</option><option value="isopod">Isopods</option><option value="springtail">Springtails</option></select></label>
   </div>
   {ownedIds.length>0&&<div className={styles.task}><label><input type="checkbox" checked={excludeOwned} onChange={e=>{setExcludeOwned(e.target.checked);setBundle([])}}/>Exclude collected species</label></div>}
   <button type="button" disabled={limit===null} onClick={generate}>{bundle.length?"Reroll":"Generate pack"}</button>
   {limit===null&&<small>Exchange rates unavailable.</small>}
   {bundle.length>0&&<>
     <strong className={styles.result}>{bundle.length} cultures · {displayed===null?formatCurrency(total,"CAD"):(currency!=="CAD"?"≈ ":"")+formatCurrency(displayed,currency)}</strong>
     <details className={styles.bundleContents} open={size==="large"||size==="inline"}><summary>Bundle contents</summary><ul>{bundle.map(p=><li key={p.slug}>{p.title}{p.variant?" · "+p.variant:""}</li>)}</ul></details>
     <div className={styles.actions}><button type="button" onClick={addBundle}>Add bundle to cart</button><Link href="/shop?view=cart">View cart</Link></div>
   </>}
   <small role="status">{notice||"Preview only. Shipping and taxes excluded. Stock is not reserved."}</small>
 </InteractiveWidgetPanel>
}
