"use client";
import styles from "@/app/admin/species/ledger-desk.module.css";
import {useEffect,useState,type ReactNode} from "react";
const tabs=["Overview","Research","Profile","Market","Evidence"] as const;
type Tab=typeof tabs[number];
export function SpeciesDeskTabs({overview,research,profile,market,evidence,initialTab="Overview"}:{overview:ReactNode;research:ReactNode;profile:ReactNode;market:ReactNode;evidence:ReactNode;initialTab?:Tab}){
 const [tab,setTab]=useState<Tab>(initialTab);
 useEffect(()=>{const care=()=>setTab("Profile");const pricing=()=>setTab("Market");window.addEventListener("podscape-combined-care",care);window.addEventListener("podscape-combined-market",pricing);return()=>{window.removeEventListener("podscape-combined-care",care);window.removeEventListener("podscape-combined-market",pricing)}},[]);
 const panels={Overview:overview,Research:research,Profile:profile,Market:market,Evidence:evidence};
 return <div style={{minWidth:0}}><nav aria-label="Species workspace" className={styles.workspaceTabs}>{tabs.map(t=><button key={t} type="button" className={styles.workspaceTab} aria-pressed={tab===t}  onClick={()=>setTab(t)}>{t}</button>)}</nav>{tabs.map(t=><div key={t} hidden={tab!==t} className={styles.workspacePanel} style={{display:tab===t?"block":"none",minWidth:0}}>{panels[t]}</div>)}</div>;
}
