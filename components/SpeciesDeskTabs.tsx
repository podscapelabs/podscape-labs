"use client";
import {useState,type ReactNode} from "react";
import styles from "@/app/admin/species/ledger-desk.module.css";

type Tab = "Research" | "Profile" | "Market";
type Props = {research:ReactNode; profile:ReactNode; market:ReactNode; overview:ReactNode; evidence:ReactNode; initialTab:Tab; marketEnabled:boolean};

export function SpeciesDeskTabs({research,profile,market,overview,evidence,initialTab,marketEnabled}:Props) {
  const [selected,setSelected] = useState<Tab>(initialTab);
  const tab = selected==="Market" && !marketEnabled ? "Research" : selected;
  const tabs:Tab[] = marketEnabled ? ["Research","Profile","Market"] : ["Research","Profile"];
  return <div>
    <nav className={styles.workspaceTabs} aria-label="Species workspace">
      {tabs.map(item=><button key={item} className={styles.workspaceTab} type="button" aria-pressed={tab===item} onClick={()=>setSelected(item)}>{item}</button>)}
    </nav>
    <div className={styles.workspacePanel} hidden={tab!=="Research"}>{research}{evidence}</div>
    <div className={styles.workspacePanel} hidden={tab!=="Profile"}>{profile}</div>
    {marketEnabled && <div className={styles.workspacePanel} hidden={tab!=="Market"}>{overview}{market}</div>}
  </div>;
}
