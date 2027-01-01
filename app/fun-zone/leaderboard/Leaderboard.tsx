"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ARCADE_GAMES} from "@/lib/fun-zone-arcade";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {RankingModal} from "@/components/RankingModal";
import styles from "./leaderboard.module.css";

type Period="daily"|"weekly"|"monthly"|"all-time";
type Standing={name:string;points:number;completions:number;position:number;mine:boolean};
type Award={board:string;period:string;place:number;exp:number;date:string};
type Board={period:Period;game:string;rows:Standing[];mine:Standing|null;participating:boolean;hideUsername:boolean;signedIn:boolean;timezone:string;awards:Award[]};
const periods:{id:Period;label:string}[]=[{id:"daily",label:"Daily"},{id:"weekly",label:"Weekly"},{id:"monthly",label:"Monthly"},{id:"all-time",label:"All time"}];
const games=ARCADE_GAMES;
const format=(n:number)=>n.toLocaleString("en-CA");
export default function Leaderboard(){
 const [period,setPeriod]=useState<Period>("weekly");
 const [game,setGame]=useState("all");
 useEffect(()=>{const requested=new URLSearchParams(window.location.search).get("game");if(requested&&games.some(item=>item.key===requested))setGame(requested);},[]);
 const [board,setBoard]=useState<Board|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [updating,setUpdating]=useState(false);
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setError("");
  fetch("/api/fun-zone/rankings?period="+encodeURIComponent(period)+"&game="+encodeURIComponent(game),{signal:controller.signal,cache:"no-store"})
   .then(async response=>{const json=await response.json();if(!response.ok)throw new Error(json.error||"Rankings are unavailable");return json as Board;})
   .then(data=>{if(!controller.signal.aborted)setBoard(data);})
   .catch(e=>{if(!controller.signal.aborted){setBoard(null);setError(e instanceof Error?e.message:"Unable to load rankings");}})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return ()=>controller.abort();
 },[period,game,reload]);
 const setHidden=async(hideUsername:boolean)=>{
  if(updating)return;setUpdating(true);setError("");
  try{
   const response=await fetch("/api/fun-zone/rankings",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({hideUsername})
   });
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Could not save username privacy");
   setLoading(true);setReload(x=>x+1);
  }catch(e){setError(e instanceof Error?e.message:"Could not update username privacy");}
  finally{setUpdating(false)}
 };
 const selectedGame=games.find(item=>item.key===game);
 const gameEntryGuides:Record<string,string>={
  "crossword-colony":"Finish a Crossword Colony puzzle by solving all its clues.",
  "colony-connections":"Complete every matching group in a Colony Connections puzzle.",
  "word-burrow":"Find the hidden word within six guesses and finish the puzzle.",
  "species-detective":"Finish all questions in a Species Detective challenge.",
  "keepers-challenge":"Complete all questions in a Keeper's Challenge puzzle.",
  "word-of-the-week":"Finish the vocabulary lesson's questions.",
  "species-quiz":"Complete all questions in a Species Quiz puzzle.",
  "word-search":"Find every hidden term in a Word Search puzzle."
 };
 const entryDescription=selectedGame?gameEntryGuides[selectedGame.key]||"Complete a puzzle in this game.":"Complete a verified puzzle in any eligible arcade game. Each unique puzzle contributes to the overall board.";
 const current=board?.period===period&&board?.game===game?board:null;
 const pending=loading||(!current&&!error);
 const entries=current?.rows||[];
 const periodLabel=periods.find(item=>item.id===period)?.label||"Weekly";
 const periodHint=period==="daily"?"Resets at midnight UTC":period==="weekly"?"Resets Monday at midnight UTC":period==="monthly"?"Resets on the 1st at midnight UTC":"All verified completions";
 return <main className={styles.page}><div className={styles.wrap}>
  <header className={styles.hero}>
   <div className={styles.heroTitle}><span className={styles.heroIcon} aria-hidden="true"><PodscapeLineIcon name="trophy"/></span><h1>Arcade Rankings</h1></div>
   <Link href="/fun-zone" className={styles.close} data-ps-action="icon" aria-label="Close Arcade Rankings"><PodscapeLineIcon name="close"/></Link>
  </header>
  <section className={styles.controls} aria-label="Ranking filters">
   <div className={styles.tabs} role="group" aria-label="Ranking period">{periods.map(p=><button key={p.id} type="button" aria-pressed={period===p.id} onClick={()=>{if(period!==p.id){setLoading(true);setPeriod(p.id)}}}>{p.label}</button>)}</div>
   <div className={styles.gameSelect}><PodscapeLineIcon name="grid"/><select id="ranking-game" aria-label="Ranked game" className={styles.select} value={game} onChange={e=>{if(game!==e.target.value){setLoading(true);setGame(e.target.value)}}}>
    <option value="all">All games</option>
    {games.map(item=><option key={item.key} value={item.key}>{item.title}</option>)}
   </select></div>
  </section>
  {error?<div role="alert" className={styles.alert}>{error} <button type="button" onClick={()=>setReload(x=>x+1)}>Try again</button></div>:null}
  <section className={styles.personal} aria-label="Your standing" aria-busy={pending}>
   <span className={styles.personalIcon} aria-hidden="true"><PodscapeLineIcon name="trophy"/></span>
   <div className={styles.personalLabel}><strong>Your rank</strong>{!pending&&current?.mine?<small>{format(current.mine.points)} pts</small>:null}</div>
   {pending?<span className={styles.personalValue}>—</span>:!current?<span className={styles.personalValue}>Unavailable</span>:!current.signedIn?<Link href="/account" className={styles.signIn}>Sign in</Link>:<strong className={styles.personalValue} data-ranked={!!current.mine}>{current.mine?"#"+format(current.mine.position):"Unranked"}</strong>}
  </section>
  <section className={styles.standings} aria-label="Ranking standings" aria-busy={pending}>
   <header className={styles.standingsHead}><h2>{periodLabel} leaderboard</h2><span>{!pending&&current?entries.length+" "+(entries.length===1?"player":"players")+" shown":null}</span></header>
   {pending?<div role="status" className={styles.empty}>Loading standings…</div>:!current?<p className={styles.empty}>Standings unavailable. Try again.</p>:!entries.length?<div className={styles.empty}><PodscapeLineIcon name="trophy"/><h3>No ranked players yet</h3><p>Complete a verified puzzle to appear here.</p><Link href={selectedGame?.href||"/fun-zone"}>Play a game →</Link></div>:<>
    <div className={styles.columnHead} aria-hidden="true"><span>Rank</span><span>Keeper</span><span>Points</span></div>
    <ol className={styles.list} aria-label={periodLabel+" rankings"}>{entries.map((entry,i)=><li key={entry.position+"-"+entry.name+"-"+i} className={styles.row} data-mine={entry.mine} data-place={entry.position<=3?entry.position:undefined}>
     <span className={styles.rank} aria-label={"Rank "+entry.position}>{entry.position===1?<PodscapeLineIcon name="trophy"/>:null}<b>{entry.position}</b></span>
     <div className={styles.player}><strong>{entry.name}</strong>{entry.mine?<span className={styles.you}>You</span>:null}</div>
     <div className={styles.points}><b>{format(entry.points)}</b><small>{format(entry.completions)} {entry.completions===1?"puzzle":"puzzles"}</small></div>
    </li>)}</ol>
   </>}
   <footer className={styles.boardFoot}>{periodHint}</footer>
  </section>
  <div className={styles.actions}>
  <div className={styles.helpAction}><RankingModal trigger="Rules & rewards" title="Arcade Rankings guide">
  <section className={styles.entryGuide}>
   <div className={styles.entryGuideHead}>
    <span className={styles.detailIcon} aria-hidden="true"><PodscapeLineIcon name="book"/></span>
    <span className={styles.detailCopy}><strong>How rankings work</strong><small>{selectedGame?selectedGame.title+" · ":""}One verified puzzle = 100 points</small></span>

   </div>
   <div className={styles.detailBody}>
    <h2 className={styles.visuallyHidden}>How to enter arcade rankings</h2>
   <p className={styles.entryIntro}>{entryDescription}</p>
   <ol className={styles.entrySteps}>
    <li><span>1</span><div><strong>Sign in</strong><small>Use a verified PodScape account so your completed puzzles are saved.</small></div></li>
    <li><span>2</span><div><strong>Complete a puzzle</strong><small>Finish a challenge and let PodScape verify the result. Only the first completion of each puzzle counts.</small></div></li>
    <li><span>3</span><div><strong>See your rank</strong><small>Verified completions count automatically. Hide your username in the privacy settings if you prefer.</small></div></li>
   </ol>
   <div className={styles.entryGuideFooter}>
    <span>Each puzzle counts in the period when it was first completed. Replays do not earn extra points or reset the date.</span>
    <Link href={selectedGame?.href||"/fun-zone"}>{selectedGame?"Play "+selectedGame.title:"Browse ranked games"} <span aria-hidden="true">→</span></Link>
   </div>
   </div>
  </section>
  <section className={styles.rewards}>
   <div className={styles.rewardsTitle}>
    <span className={styles.detailIcon} aria-hidden="true"><PodscapeLineIcon name="trophy"/></span>
    <span className={styles.detailCopy}><strong>Podium rewards & achievements</strong><small>Bonus EXP for eligible placements</small></span>

   </div>
   <div className={styles.detailBody}>
    <p className={styles.rewardRule}>Finish on the podium to earn bonus EXP when eligible ranking periods close.</p>
   <div className={styles.rewardTableWrap}><table className={styles.rewardTable}>
    <thead><tr><th scope="col">Board</th><th scope="col">1st</th><th scope="col">2nd</th><th scope="col">3rd</th></tr></thead>
    <tbody>
     {([{key:"daily",label:"Daily",values:[50,30,15]},
      {key:"weekly",label:"Weekly",values:[200,125,75]},
      {key:"monthly",label:"Monthly",values:[500,300,175]},
      {key:"all-time",label:"All-time milestone",values:[750,450,250]}] as const).map(row=><tr key={row.key}><th scope="row">{row.label}</th>{row.values.map((value,i)=><td key={i}>+{value} <small>EXP</small></td>)}</tr>)}
    </tbody>
   </table></div>
   <p className={styles.rewardRule}>These are overall arcade rewards. Each individual game board earns 25% of the listed EXP, with a maximum of two game-board payouts per period. All-time milestones pay only once per improvement, not at every refresh.</p>
   <div className={styles.rewardMilestones}>
    <span><PodscapeLineIcon name="achievement"/> A Place on the Podium</span>
    <span><PodscapeLineIcon name="achievement"/> Crowned for a Week</span>
    <span><PodscapeLineIcon name="achievement"/> Three-Peat <small>Hidden</small></span>
    <span><PodscapeLineIcon name="achievement"/> Arcade Legend <small>Hidden</small></span>
   </div>
   <p className={styles.rewardRule}>Rewards require at least two eligible players on a board and verified first-time puzzle completions.</p>
   <div className={styles.rewardHistory}><h3>Your recent rewards</h3>
    {!board?.signedIn?<p>Sign in to see your ranking rewards and achievements.</p>:!board.awards?.length?<p>No podium rewards yet. The next completed rankings may be your first!</p>:
     <div className={styles.rewardHistoryList}>{board.awards.map((award,i)=><div key={award.period+"-"+award.board+"-"+award.date+"-"+i}>
      <span><strong>{award.board==="all"?"Overall Arcade":games.find(g=>g.key===award.board)?.title||award.board}</strong><small>{award.period==="all-time"?"All-time milestone":award.period} · #{award.place}</small></span>
      <b>+{format(award.exp)} EXP</b>
     </div>)}</div>}
   </div>
   </div>
  </section>

  <p className={styles.note}>Ties share a rank. Daily, weekly and monthly boards reset by UTC calendar periods; all-time standings persist. You can hide your username in privacy settings.</p>
  </RankingModal></div>

  {board?.signedIn?<div className={styles.privacyAction}><RankingModal trigger="Name privacy" title="Ranking name privacy" subtle>
      <label className={styles.namePrivacy}>
      <input type="checkbox" checked={board.hideUsername===true} disabled={updating||loading}
       onChange={event=>setHidden(event.target.checked)}/>
      <span><strong>Hide my username</strong><small>{board.hideUsername?"You appear as Anonymous Keeper. Your points and placement remain visible.":"Show Anonymous Keeper instead of your display name on public rankings."}</small></span>
     </label>
     <small className={styles.privacyHint}>Your rank and score update automatically · You control your public name</small>
      <p className={styles.rewardRule}>Only your public display name is replaced. Your rank, points, achievements and EXP rewards remain unchanged.</p>
     </RankingModal></div>:null}
  </div>
  <Link href="/account/progress/rankings" className={styles.expLink}><span><PodscapeLineIcon name="achievement"/> Lifetime EXP rankings</span><PodscapeLineIcon name="arrow-right"/></Link>
 </div></main>;
}
