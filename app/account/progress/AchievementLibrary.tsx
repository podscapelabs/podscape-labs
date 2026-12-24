"use client";
import {useEffect,useState} from "react";
import {libraryCategories,type LibraryEntry,type LibraryPage} from "@/lib/achievement-engine/library";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import MasteryLibrary from "./MasteryLibrary";
import styles from "./achievement-library.module.css";
export default function AchievementLibrary({initialMode="achievements",initialQuery=""}:{initialMode?:"achievements"|"mastery";initialQuery?:string}){
 const [mode,setMode]=useState<"achievements"|"mastery">(initialMode);
 const [draft,setDraft]=useState(initialQuery),[query,setQuery]=useState(initialQuery),[category,setCategory]=useState(""),[rarity,setRarity]=useState(""),[status,setStatus]=useState(initialQuery?"all":"earned");
 const [rows,setRows]=useState<LibraryEntry[]>([]),[cursor,setCursor]=useState<string|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(""),[partial,setPartial]=useState(false),[more,setMore]=useState<string|null>(null),[retry,setRetry]=useState(0);
 const [history,setHistory]=useState<(string|null)[]>([]);
 useEffect(()=>{const timer=setTimeout(()=>setQuery(draft.trim()),250);return()=>clearTimeout(timer)},[draft]);
 useEffect(()=>{setMore(null);setHistory([]);setRows([]);setCursor(null)},[query,category,rarity,status]);
 useEffect(()=>{
 if(mode!=="achievements")return;
 const controller=new AbortController();
 setBusy(true);setError("");
 const params=new URLSearchParams({q:query,category,rarity,status,limit:"12"});
 if(more)params.set("after",more);
 fetch("/api/progress/achievement-library?"+params,{signal:controller.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("Could not load achievements.");return await r.json() as LibraryPage&{dynamicIncluded:boolean}}).then(data=>{
 if(controller.signal.aborted)return;
 setRows(data.entries);setCursor(data.nextCursor);setPartial(!data.dynamicIncluded);
 }).catch(e=>{if(!controller.signal.aborted)setError(e.message||"Could not load achievements.")}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
 return()=>controller.abort();
 },[query,category,rarity,status,more,retry,mode]);
 const groups=new Map<string,LibraryEntry[]>();
 for(const a of rows){const key=a.family?JSON.stringify([a.family,a.subjectId]):a.key;const group=groups.get(key)??[];group.push(a);groups.set(key,group)}
 const renderEntry=(a:LibraryEntry)=><details key={a.key} className={styles.entry} data-rarity={a.rarity||"unclassified"} data-earned={Boolean(a.unlockedAt)}><summary><span className={styles.badgeHeading}><span className={styles.badgeArt} aria-hidden="true"><PodscapeLineIcon name={a.unlockedAt?"trophy":"achievement"}/></span><span><strong>{a.title}</strong><small>{a.category} · {a.rarity??"Rarity pending"} · {a.unlockedAt?"Unlocked":"Locked"}</small></span></span><span className={styles.exp}>+{a.exp} EXP</span></summary><p>{a.description}</p>{a.progress&&<div className={styles.milestoneProgress}><small>Current progress · {a.progress.value.toLocaleString()} / {a.progress.target.toLocaleString()} {a.progress.unit}</small><progress aria-label={a.title+" current progress"} value={Math.min(a.progress.value,a.progress.target)} max={a.progress.target}/>{a.unlockedAt&&a.progress.value<a.progress.target&&<small>Previously earned — your badge is permanent.</small>}</div>}<p className={styles.unlockState}>{a.unlockedAt?"Achievement earned":"Unlock requirement: "+a.description}</p><p>{a.percentage!==null?a.percentage+"% of keepers active in the last 90 days unlocked this achievement.":"Rarity appears once at least 100 keepers are active and at least 5 of them have unlocked this achievement."}</p>{a.unlockedAt&&<p>Earned {new Date(a.unlockedAt).toLocaleDateString()}</p>}</details>;
 return <section className={styles.library} aria-label="Unified achievement library"><div className={styles.filters}><button aria-pressed={mode==="achievements"} onClick={()=>setMode("achievements")}>Achievements</button><button aria-pressed={mode==="mastery"} onClick={()=>setMode("mastery")}>Mastery</button></div>{mode==="mastery"?<MasteryLibrary initialQuery={draft} onQueryChange={setDraft}/>:<>
 
 <input type="search" maxLength={100} aria-label="Search achievements" placeholder="Search achievements or species…" value={draft} onChange={e=>setDraft(e.target.value)}/>
 <div className={styles.filters}>
 <select aria-label="Unlock status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All achievements</option><option value="earned">Unlocked</option><option value="locked">Locked</option></select>
 <select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{libraryCategories.map(c=><option key={c}>{c}</option>)}</select>
 <select aria-label="Rarity" value={rarity} onChange={e=>setRarity(e.target.value)}><option value="">All rarities</option>{["common","uncommon","rare","epic","legendary","mythic"].map(r=><option key={r} value={r}>{r}</option>)}</select>
 </div>
 {!busy&&rows.some(a=>!a.rarity)&&<small>Rarity is calculated from community unlock rates once enough keeper data is available.</small>}
 {partial&&!busy&&<p>Showing available achievements. Dynamic milestones may not be available yet.</p>}
 <div aria-live="polite">{error?<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:null}{busy?<p>Loading achievements…</p>:!rows.length&&!error?<p>No matching achievements.</p>:null}</div>
 <div className={styles.results}>{[...groups].map(([key,group])=>group[0].family?<details key={key} className={styles.entry}><summary><span><strong>{group[0].title.split(" · ").slice(0,-1).join(" · ")}</strong><small>{group.filter(a=>a.unlockedAt).length} earned · {group.length} matching tiers loaded</small></span><span aria-hidden="true">⌄</span></summary><div className={styles.results}>{group.map(renderEntry)}</div></details>:renderEntry(group[0]))}</div>
 <div className={styles.filters}><button disabled={busy||!history.length} onClick={()=>{setMore(history[history.length-1]??null);setHistory(h=>h.slice(0,-1))}}>Previous</button><small>Page {history.length+1}</small><button disabled={busy||!cursor} onClick={()=>{if(cursor){setHistory(h=>[...h,more]);setMore(cursor)}}}>Next</button></div>
 </>}</section>;
}
