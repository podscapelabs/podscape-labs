"use client";

import {useEffect,useState} from "react";
import {arcadeCycleAt,headlineAt,newsImpactAt,STOCKS} from "@/lib/pod-exchange";
import {WidgetBulletin,type WidgetSize} from "./WidgetGrid";

export function HomeMarketNews({size="large"}:{size?:WidgetSize}={}){
 const [cycle,setCycle]=useState<number|null>(null);
 const [feed,setFeed]=useState<{mode:"legacy";cycle:number}|{mode:"v3";cycle:number;cutoverCycle:number;bulletin:{symbol:string;headline:string;detail:string;publishedMinute:number};quotes:Record<string,number>;previous:Record<string,number>}|null>(null);
 const [feedError,setFeedError]=useState(false);
 useEffect(()=>{
  let alive=true;
  const refresh=async()=>{
   setCycle(arcadeCycleAt(Date.now()));
   try{
    const response=await fetch("/api/fun-zone/pod-exchange/market?range=10m",{cache:"no-store"});
    if(!response.ok)throw Error("Market unavailable");
    const data=await response.json();
    if(alive){setFeed(data);setFeedError(false);}
   }catch{if(alive)setFeedError(true);}
  };
  void refresh();
  const timer=window.setInterval(()=>void refresh(),15_000);
  return()=>{alive=false;window.clearInterval(timer)};
 },[]);
 const v3=feed?.mode==="v3"?feed:null;
 const story=cycle===null?null:v3?{story:v3.bulletin,publishedCycle:v3.cutoverCycle+v3.bulletin.publishedMinute}:headlineAt(cycle);
 const company=story?STOCKS.find(stock=>stock.symbol===story.story.symbol):null;
 const impact=story&&cycle!==null?v3?((v3.quotes[story.story.symbol]||1)/(v3.previous[story.story.symbol]||1)-1):newsImpactAt(story.story.symbol,cycle):0;
 const storyAge=story&&cycle!==null?cycle-story.publishedCycle:0;
 return <WidgetBulletin title="Market News" icon="news" label={(company?.symbol||"PODX")+" · Fictional market"} headline={feedError?"Market headlines unavailable":story?.story.headline||"Checking the latest bulletin…"} description={size==="large"&&!feedError?story?.story.detail:undefined} detail={size==="large"&&story&&!feedError?(impact>=0?"+":"")+(impact*100).toFixed(1)+"% "+(v3?"market move":"news impact")+" · "+(storyAge===0?"Breaking":storyAge===1?"Cooling":"Fading"):undefined} href="/fun-zone/pod-exchange" action="Exchange"/>;
}
