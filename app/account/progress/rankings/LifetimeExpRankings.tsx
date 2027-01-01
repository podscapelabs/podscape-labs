"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {RankingModal} from "@/components/RankingModal";
import styles from "@/app/fun-zone/leaderboard/leaderboard.module.css";
import details from "./lifetime-rankings.module.css";
type Keeper={name:string;exp:number;level:number;position:number;mine:boolean};
type Board={rows:Keeper[];mine:Keeper|null;participating:boolean;hideUsername:boolean;signedIn:boolean};
const format=(n:number)=>n.toLocaleString("en-CA");
export default function LifetimeExpRankings(){
 const [board,setBoard]=useState<Board|null>(null);
 const [loading,setLoading]=useState(true);
 const [updating,setUpdating]=useState(false);
 const [error,setError]=useState("");
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setError("");
  fetch("/api/progress/rankings",{cache:"no-store",signal:controller.signal})
   .then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"Rankings unavailable");return result as Board;})
   .then(value=>{if(!controller.signal.aborted)setBoard(value)})
   .catch(reason=>{if(!controller.signal.aborted){setBoard(null);setError(reason instanceof Error?reason.message:"Could not load rankings");}})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return ()=>controller.abort();
 },[reload]);
 const setHidden=async(hideUsername:boolean)=>{
  if(updating)return;setUpdating(true);setError("");
  try{
   const response=await fetch("/api/progress/rankings",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({hideUsername})
   });
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Could not update username privacy");
   setLoading(true);setReload(x=>x+1);
  }catch(error){setError(error instanceof Error?error.message:"Could not update username privacy");}
  finally{setUpdating(false)}
 };
 const rows=board?.rows||[];
 return <main className={styles.page}><div className={styles.wrap}>
  <header className={styles.hero}>
   <div className={styles.heroTitle}><span className={styles.heroIcon} aria-hidden="true"><PodscapeLineIcon name="trophy"/></span><h1 aria-label="Lifetime EXP Rankings">Lifetime Rankings</h1></div>
   <Link href="/account/progress" className={styles.close} data-ps-action="icon" aria-label="Close Lifetime EXP Rankings"><PodscapeLineIcon name="close"/></Link>
  </header>
  {error?<div role="alert" className={styles.alert}><span>{error}</span><button type="button" onClick={()=>setReload(v=>v+1)}>Retry</button></div>:null}
  <section className={styles.personal} aria-label="Your lifetime standing" aria-busy={loading}>
   <span className={styles.personalIcon} aria-hidden="true"><PodscapeLineIcon name="trophy"/></span>
   <div className={styles.personalLabel}><strong>Your rank</strong>{!loading&&board?.mine?<small>Level {format(board.mine.level)} · {format(board.mine.exp)} EXP</small>:null}</div>
   {loading?<span className={styles.personalValue}>—</span>:!board?<span className={styles.personalValue}>Unavailable</span>:!board.signedIn?<Link href="/account" className={styles.signIn}>Sign in</Link>:<strong className={styles.personalValue} data-ranked={!!board.mine}>{board.mine?"#"+format(board.mine.position):"Unranked"}</strong>}
  </section>
  <section className={styles.standings} aria-label="Lifetime EXP standings" aria-busy={loading}>
   <header className={styles.standingsHead}><h2>All-time leaderboard</h2><span>{!loading&&board?rows.length+" "+(rows.length===1?"keeper":"keepers")+" shown":null}</span></header>
   {loading?<div role="status" className={styles.empty}>Loading standings…</div>:!board?<p className={styles.empty}>Rankings temporarily unavailable.</p>:!rows.length?<div className={styles.empty}><PodscapeLineIcon name="trophy"/><h3>No ranked keepers yet</h3><p>Earn EXP to enter the leaderboard.</p></div>:<>
    <div className={styles.columnHead} aria-hidden="true"><span>Rank</span><span>Keeper</span><span>EXP</span></div>
    <ol className={styles.list} aria-label="Lifetime rankings">{rows.map((keeper,index)=><li key={keeper.position+"-"+index} className={styles.row} data-mine={keeper.mine} data-place={keeper.position<=3?keeper.position:undefined}>
     <span className={styles.rank} aria-label={"Rank "+keeper.position}>{keeper.position===1?<PodscapeLineIcon name="trophy"/>:null}<b>{keeper.position}</b></span>
     <div className={styles.player}><strong>{keeper.name}</strong>{keeper.mine?<span className={styles.you}>You</span>:null}</div>
     <div className={styles.points}><b>{format(keeper.exp)}</b><small>Level {format(keeper.level)}</small></div>
    </li>)}</ol>
   </>}
  </section>
  <div className={styles.actions}>
  <div className={styles.helpAction}><RankingModal trigger="How rankings work" title="Keeper rankings explained">
  <div className={details.explainer}>
   <div><span className={details.statIcon}><PodscapeLineIcon name="achievement"/></span><div><strong>Lifetime EXP</strong><small>Ranked by total earned experience, across every eligible PodScape activity.</small></div></div>
   <div><span className={details.statIcon}><PodscapeLineIcon name="leaf"/></span><div><strong>Keeper level</strong><small>Displayed alongside EXP using the same level system as My Progress.</small></div></div>
  </div>

  <section className={details.future}>
   <span className={details.futureIcon} aria-hidden="true"><PodscapeLineIcon name="leaf"/></span>
   <div><small>COMING LATER</small><h2>Molt & Prestige</h2><p>Reach new progression milestones, earn a prestige emblem and begin a new leveling journey. Lifetime EXP rankings will remain distinct from future Molt cycles; no reset is active now.</p></div>
  </section>

  <p className={styles.note}>Rankings use recorded lifetime EXP. Tied totals share a rank. Earned EXP is ranked automatically; usernames can be anonymized. There are no extra rewards just for appearing on this leaderboard.</p>
  </RankingModal></div>

   {board?.signedIn?<div className={styles.privacyAction}><RankingModal trigger="Name privacy" title="Lifetime ranking privacy" subtle>
      <label className={styles.namePrivacy}>
      <input type="checkbox" checked={board.hideUsername===true} disabled={updating||loading}
       onChange={event=>setHidden(event.target.checked)}/>
      <span><strong>Hide my username</strong><small>{board.hideUsername?"Anonymous Keeper is shown publicly; your level and EXP remain visible.":"Show Anonymous Keeper instead of your display name on the leaderboard."}</small></span>
     </label>
     <small className={styles.privacyHint}>Your level and EXP are ranked automatically · Username privacy is optional</small>
      <p className={styles.note}>Hiding your name does not hide your EXP, keeper level or leaderboard placement.</p>
     </RankingModal></div>:null}
  </div>
  <Link href="/fun-zone/leaderboard" className={styles.expLink}><span><PodscapeLineIcon name="trophy"/> Arcade Rankings</span><PodscapeLineIcon name="arrow-right"/></Link>
 </div></main>;
}
