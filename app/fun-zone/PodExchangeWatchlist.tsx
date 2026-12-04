"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {arcadeCycleAt,decodeSavedPortfolio,defaultPortfolio,priceAt,sanitizePortfolio,STOCKS,STORAGE_KEY,totalValue,type Portfolio} from "@/lib/pod-exchange";
import styles from "./fun-zone-portal.module.css";
import {WidgetMetric,type WidgetSize} from "@/components/WidgetGrid";
import {DuckBucks,DuckBuckIcon} from "@/components/DuckBucks";
import {ExchangeCompanyIcon} from "@/components/ExchangeCompanyIcon";
export function PodExchangeWatchlist({size="large"}:{size?:WidgetSize}={}){
 const [time,setTime]=useState<number|null>(null);
 const [portfolio,setPortfolio]=useState<Portfolio>(defaultPortfolio);
 const [portfolioAvailable,setPortfolioAvailable]=useState(false);
 const [market,setMarket]=useState<{mode:"legacy";cycle:number}|{mode:"v3";cycle:number;quotes:Record<string,number>;previous:Record<string,number>}|null>(null);
 useEffect(()=>{
  let mounted=true;
  const read=async()=>{
   if(document.visibilityState!=="visible")return;
   try{
    const [response,quoteResponse]=await Promise.all([
     fetch("/api/fun-zone/pod-exchange",{cache:"no-store"}),
     fetch("/api/fun-zone/pod-exchange/market?range=10m",{cache:"no-store"})
    ]);
    if(!quoteResponse.ok){if(mounted)setMarket(null);}
    else{const shared=await quoteResponse.json();if(mounted)setMarket(shared);}

    if(response.ok){
     const data=await response.json() as {exists:boolean;portfolio:Portfolio|null;userId?:string};
     if(!mounted)return;
     if(data.exists&&data.portfolio){
      setPortfolio(sanitizePortfolio(data.portfolio));setPortfolioAvailable(true);return;
     }
     // Do not show another account's cached wallet while initializing.
     const owner=localStorage.getItem(STORAGE_KEY+":cloud-owner");
     if(owner&&owner!==data.userId){setPortfolioAvailable(false);return;}
     // A brand-new account may have an unclaimed beta wallet.
    }else if(response.status!==401){
     // Unknown server status must never be presented as a new 10,000 wallet.
     if(mounted)setPortfolioAvailable(false);return;
    }
    const key=response.status===401&&localStorage.getItem(STORAGE_KEY+":cloud-owner")?STORAGE_KEY+":guest":STORAGE_KEY;
    const saved=decodeSavedPortfolio(localStorage.getItem(key));
    if(mounted){setPortfolio(saved.portfolio);setPortfolioAvailable(true)}
   }catch{if(mounted)setPortfolioAvailable(false)}
  };
  void read();setTime(Date.now());
  const timer=window.setInterval(()=>{setTime(Date.now());void read()},45_000);
  const update=()=>{setTime(Date.now());void read()};
  window.addEventListener("storage",update);
  window.addEventListener("focus",update);
  document.addEventListener("visibilitychange",update);
  window.addEventListener("podscape-exchange-wallet-updated",update);
  return()=>{mounted=false;window.clearInterval(timer);window.removeEventListener("storage",update);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);window.removeEventListener("podscape-exchange-wallet-updated",update)}
 },[]);
 const cycle=arcadeCycleAt(time??0);
 const currentMarket=market?.cycle===cycle?market:null;
 const quote=currentMarket?.mode==="v3"?currentMarket.quotes:null;
 const price=currentMarket?.mode==="v3"?currentMarket.quotes.DUCK:priceAt("DUCK",cycle);
 const previous=currentMarket?.mode==="v3"?currentMarket.previous.DUCK:priceAt("DUCK",cycle-1);
 const gain=(price/previous-1)*100;
 if(size!=="large")return <WidgetMetric title="Market Watch" icon="gamepad" metrics={[{label:"Portfolio · DB",value:time!==null&&portfolioAvailable&&currentMarket?Math.round(totalValue(portfolio,cycle,quote||undefined)):"—"},...(size==="medium"?[{label:"DUCK price · DB",value:time!==null&&currentMarket?price.toFixed(2):"—"},{label:"Tick change",value:time!==null&&currentMarket?gain.toFixed(2)+"%":"—"}]:[])]} href="/fun-zone/pod-exchange" action="Exchange" note="Fictional currency"/>;
 return <section className={styles.exchangeWidget} aria-label="Duck Bucks watchlist">
  <span className={styles.eyebrow}>POD EXCHANGE</span><h2><DuckBuckIcon size={23}/> Market Watch</h2>
  <div className={styles.watchlistStats}>
   <span><small>Portfolio value</small><strong>{time===null||!portfolioAvailable||!currentMarket?"Syncing…":<DuckBucks amount={totalValue(portfolio,cycle,quote||undefined)}/>}</strong></span>
   <span><small style={{display:"flex",alignItems:"center",gap:6}}><ExchangeCompanyIcon symbol="DUCK" size={17}/> DUCK · Rubber Ducky Inc.</small><strong>{time===null||!currentMarket?"Loading…":<DuckBucks amount={price}/>}</strong><small>{time===null||!currentMarket?"Syncing quotes":(gain>=0?"+":"")+gain.toFixed(2)+"% this tick"}</small></span>
  </div>
  <div className={styles.watchlistFoot}><span>{STOCKS.length} companies · 1-minute prices</span><Link href="/fun-zone/pod-exchange">Trade now →</Link></div>
 </section>;
}
