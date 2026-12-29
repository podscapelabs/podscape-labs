"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import styles from "./fun-zone-portal.module.css";
import type {WidgetSize} from "@/components/WidgetGrid";
type Player={name:string;position:number;mine:boolean;points?:number;exp?:number;level?:number};
type Board={rows:Player[];mine:Player|null;participating:boolean};
type Kind="arcade"|"lifetime";
const boards=[{id:"arcade",label:"Weekly Arcade",href:"/fun-zone/leaderboard"},{id:"lifetime",label:"Lifetime EXP",href:"/account/progress/rankings"}] as const;
type State={arcade?:Board;lifetime?:Board;attempted:boolean};
const readable=(value:number)=>value.toLocaleString("en-CA",{maximumFractionDigits:0});
function placement(board:Board|undefined,attempted:boolean){return board?.mine?"#"+readable(board.mine.position):board?"Unranked":attempted?"Unavailable":"—"}
async function fetchBoard(url:string,signal:AbortSignal):Promise<Board|undefined>{
 try{const response=await fetch(url,{cache:"no-store",signal});if(!response.ok)return undefined;return await response.json() as Board}catch{return undefined}
}
export function FunZoneRankingsSpotlight({size="large"}:{size?:WidgetSize}={}){
 const [active,setActive]=useState<Kind>("arcade");
 const [data,setData]=useState<State>({attempted:false});
 useEffect(()=>{
  let live=true;const controller=new AbortController();
  const refresh=async()=>{const [arcade,lifetime]=await Promise.all([fetchBoard("/api/fun-zone/rankings?period=weekly&game=all",controller.signal),fetchBoard("/api/progress/rankings",controller.signal)]);if(live)setData({arcade,lifetime,attempted:true})};
  void refresh();const timer=window.setInterval(()=>{if(!document.hidden)void refresh()},60_000);
  return()=>{live=false;controller.abort();window.clearInterval(timer)};
 },[]);
 const board=data[active],meta=boards.find(b=>b.id===active)!;
 return <section className={styles.rankWidget} data-ranking-size={size} aria-label="Rankings">
  <header><h2>Rankings</h2><PodscapeLineIcon name="trophy"/></header>
  {size!=="large"?<div className={styles.rankPlacements}>{(size==="small"?boards.slice(0,1):boards).map(b=><Link key={b.id} href={b.href} aria-label={b.label+" placement: "+placement(data[b.id],data.attempted)}><small>{b.label}</small><strong data-ranked={!!data[b.id]?.mine}>{placement(data[b.id],data.attempted)}</strong></Link>)}</div>:<>
   <div className={styles.rankTabs} role="group" aria-label="Choose leaderboard">{boards.map(b=><button key={b.id} type="button" aria-pressed={active===b.id} onClick={()=>setActive(b.id)}>{b.label}</button>)}</div>
   <div className={styles.rankPersonal}><span>Your placement</span><strong data-ranked={!!board?.mine}>{placement(board,data.attempted)}</strong></div>
   <div className={styles.rankTop}>{board?.rows.length?board.rows.slice(0,3).map((person,i)=><div key={i} className={styles.rankTopRow}><strong>#{person.position}</strong><span>{person.name}{person.mine?" · You":""}</span><b>{readable(active==="arcade"?person.points||0:person.exp||0)} {active==="arcade"?"pts":"EXP"}</b></div>):<p>{!data.attempted?"Checking standings…":!board?"Standings temporarily unavailable":"No ranked players yet."}</p>}</div>
   <Link className={styles.rankLink} href={meta.href}>Full leaderboard <PodscapeLineIcon name="arrow-right"/></Link>
  </>}
 </section>
}
