import Link from "next/link";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {PortalShell} from "@/components/PortalShell";
import {keeperPrestige} from "@/lib/achievement-engine/prestige";
import type {Seal,Step} from "@/lib/achievement-engine/mastery-album";
import styles from "./mastery-album.module.css";

const count=(n:number)=>n.toLocaleString("en-CA");
function Medallion({seal,large=false}:{seal:Seal;large?:boolean}){
 const complete=seal.earned===seal.total;
 return <span className={styles.medallion} data-mastered={complete} data-large={large}>
  <svg className={styles.ring} viewBox="0 0 112 112" aria-hidden="true">
   <circle cx="56" cy="56" r="50" className={styles.track}/>
   <circle cx="56" cy="56" r="50" pathLength="100" strokeDasharray={seal.earned/seal.total*100+" 100"} transform="rotate(-90 56 56)" className={styles.fill}/>
  </svg>
  <span className={styles.photo}>{seal.image?<img src={seal.image} alt="" loading={large?"eager":"lazy"} style={{objectPosition:(seal.imagePositionX??50)+"% "+(seal.imagePositionY??50)+"%"}}/>:<PodscapeLineIcon name="leaf"/>}</span>
  {complete&&<span className={styles.goldBadge}><PodscapeLineIcon name="trophy"/></span>}
 </span>;
}
function Path({seal}:{seal:Seal}){
 return <div className={styles.path}>
  <Link className={styles.back} href="/account/progress#mastery"><span aria-hidden="true">←</span> Mastery collection</Link>
  <header className={styles.pathHero}>
   <Medallion seal={seal} large/>
   <h1>{seal.name}</h1>
   <p>{seal.earned===seal.total?"Mastery complete":seal.earned+" of "+seal.total+" milestones completed"}</p>
  </header>
  <ol className={styles.timeline}>
   {seal.steps.map(step=><li key={step.id} data-complete={step.complete}>
    <span className={styles.pathMark}><PodscapeLineIcon name={step.complete?"check":"lock"}/></span>
    <div><strong>{step.title}</strong><p>{step.detail}</p>{step.complete?<small>{step.earnedAt?"Earned "+new Date(step.earnedAt).toLocaleDateString("en-CA",{timeZone:"UTC"}):"Requirement met"}</small>:<><small>{count(step.value)} / {count(step.target)} {step.unit}</small><progress aria-label={step.title+" progress"} value={Math.min(step.value,step.target)} max={step.target}/></>}</div>
   </li>)}
  </ol>
  <div className={styles.finish} data-complete={seal.earned===seal.total}><PodscapeLineIcon name="trophy"/><div><strong>{seal.earned===seal.total?"Golden mastery seal earned":"Golden mastery seal"}</strong><p>{seal.earned===seal.total?"Every milestone completed.":"Complete every milestone to earn your golden seal."}</p></div></div>
 </div>;
}
export default function AchievementPortal({exp,seals,keeper,selected,query,partial}:{exp:number|null;seals:Seal[];keeper:Step[];selected?:Seal;query:string;partial:boolean}){
 const prestige=exp===null?null:keeperPrestige(exp);
 const visible=query?seals.filter(s=>s.name.toLowerCase().includes(query.toLowerCase())):seals;
 const mastered=seals.filter(s=>s.earned===s.total).length;
 return <main className={styles.page}><div className={styles.wrap}>
  {partial&&<p className={styles.notice} role="status">Some progression data is temporarily unavailable. Reload to check again.</p>}
  {selected?<Path seal={selected}/>:<>
  <PortalShell title="My Progress" icon="achievement" search={null} shortcuts={null}/>
  <section className={styles.keeper} aria-labelledby="keeper">
   <div className={styles.keeperMark}><PodscapeLineIcon name="achievement"/></div>
   <div className={styles.keeperCopy}><h2 id="keeper">{prestige?"Keeper Level "+prestige.level:"Keeper progression"}</h2>
    {prestige&&exp!==null?<><p>Molt {prestige.molt} · {count(exp)} lifetime EXP</p><progress aria-label="Level progress" value={prestige.cycleExp-prestige.levelStart} max={prestige.levelEnd-prestige.levelStart}/><small>{count(prestige.levelEnd-prestige.cycleExp)} EXP to {prestige.level===50?"next Molt":"level "+(prestige.level+1)}</small></>:<p>Lifetime EXP is temporarily unavailable.</p>}
   </div>
  </section>
  <section className={styles.album} id="mastery" aria-labelledby="mastery-title">
   <div className={styles.sectionHead}><h2 id="mastery-title">Mastery collection</h2><span>{mastered} / {seals.length} mastered</span></div>
   {seals.length>12||query?<form className={styles.search} action="/account/progress#mastery" method="get"><PodscapeLineIcon name="search"/><input name="q" type="search" defaultValue={query} maxLength={100} aria-label="Find a mastery seal" placeholder="Find a mastery seal…"/><button aria-label="Search mastery seals"><PodscapeLineIcon name="arrow-right"/></button>{query&&<Link href="/account/progress#mastery" aria-label="Clear search">Clear</Link>}</form>:null}
   {visible.length?<div className={styles.seals}>{visible.map(seal=><Link key={seal.id} className={styles.seal} href={"/account/progress?species="+encodeURIComponent(seal.id)} aria-label={seal.name+", "+seal.earned+" of "+seal.total+" milestones. View mastery path."}><Medallion seal={seal}/><strong>{seal.name}</strong><small data-mastered={seal.earned===seal.total}>{seal.earned===seal.total?"Mastered":seal.earned+" / "+seal.total}</small></Link>)}</div>:
    <div className={styles.empty}><PodscapeLineIcon name="leaf"/><strong>{query?"No matching seals":"Your mastery collection starts here"}</strong><p>{query?"Try another species name.":"Establish a colony to begin its mastery journey."}</p>{!query&&!partial&&<Link href="/keeper">My Colonies →</Link>}</div>}
  </section>
  <section className={styles.milestones} aria-labelledby="milestones-title">
   <div className={styles.sectionHead}><h2 id="milestones-title">Keeper milestones</h2><span>{keeper.filter(s=>s.complete).length} / {keeper.length}</span></div>
   <div className={styles.milestoneGrid}>{keeper.map(step=><details className={styles.milestone} key={step.id} data-complete={step.complete}><summary><span className={styles.milestoneIcon}><PodscapeLineIcon name={step.complete?"trophy":"lock"}/></span><strong>{step.title}</strong><small>{step.complete?"Completed":count(Math.min(step.value,step.target))+" / "+count(step.target)}</small></summary><p>{step.detail}</p>{step.earnedAt&&<small>Earned {new Date(step.earnedAt).toLocaleDateString("en-CA",{timeZone:"UTC"})}</small>}</details>)}</div>
  </section>
  </>}
 </div></main>;
}
