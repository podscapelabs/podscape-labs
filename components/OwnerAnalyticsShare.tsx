"use client";
import {useState} from "react";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "@/app/account/owner-tools/analytics/page.module.css";
export function OwnerAnalyticsShare({summary}:{summary:string}){
 const [status,setStatus]=useState("");
 return <div className={styles.sharePanel}><div className={styles.sectionHeading}><h2>Share a milestone</h2><button type="button" className={styles.copyButton} onClick={async()=>{try{await navigator.clipboard.writeText(summary);setStatus("Copied!")}catch{setStatus("Select the text below to copy it manually.")}}}><PodscapeLineIcon name="note"/> Copy summary</button></div><textarea aria-label="Shareable aggregate statistics" readOnly value={summary} rows={8}/><p role="status" className={styles.notice}>{status||"Aggregate totals only. No member names, emails or individual colony details."}</p></div>;
}
