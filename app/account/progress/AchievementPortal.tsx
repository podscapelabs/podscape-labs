"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {PortalShell} from "@/components/PortalShell";
import {PortalInlinePanel} from "@/components/PortalInlinePanel";
import {keeperPrestige} from "@/lib/achievement-engine/prestige";
import type {Seal,Step} from "@/lib/achievement-engine/mastery-album";
import styles from "./mastery-album.module.css";

const count=(n:number)=>n.toLocaleString("en-CA");
const earnedDate=(date:string)=>new Date(date).toLocaleDateString("en-CA",{timeZone:"UTC"});
type Panel={kind:"collection"|"milestones"}|{kind:"species";id:string}|{kind:"keeper";id:string}|null;
function Medallion({seal,large=false}:{seal:Seal;large?:boolean}){
 const complete=seal.earned===seal.total;
 return <span className={styles.medallion} data-mastered={complete} data-large={large}>
  <svg className={styles.ring} viewBox="0 0 112 112" aria-hidden="true">
   <circle cx="56" cy="56" r="50" className={styles.track}/>
   <circle cx="56" cy="56" r="50" pathLength="100" strokeDasharray={seal.earned/seal.total*100+" 100"} transform="rotate(-90 56 56)" className={styles.fill}/>
  </svg>
  <span className={styles.photo}>{seal.image?<img src={seal.image} alt="" loading={large?"eager":"lazy"} style={{objectPosition:(seal.imagePositionX??50)+"% "+(seal.imagePositionY??50)+"%",transform:"scale("+(seal.imageZoom||1)+")"}}/>:<PodscapeLineIcon name="leaf"/>}</span>
  {complete&&<span className={styles.goldBadge}><PodscapeLineIcon name="trophy"/></span>}
 </span>;
}
function Path({seal}:{seal:Seal}){
 return <div className={styles.path}>
  <header className={styles.pathHero}>
   <Medallion seal={seal} large/>
   <div><h3>{seal.name}</h3><p>{seal.earned===seal.total?"Mastery complete":seal.earned+" of "+seal.total+" milestones completed"}</p>{seal.keepingDays!==null&&<p className={styles.keepingDuration}>Keeping for {count(seal.keepingDays)} {seal.keepingDays===1?"day":"days"}</p>}</div>
  </header>
  <ol className={styles.timeline}>
   {seal.steps.map(step=><li key={step.id} data-complete={step.complete}>
    <span className={styles.pathMark}><PodscapeLineIcon name={step.complete?"check":"lock"}/></span>
    <div><strong>{step.title}</strong>{step.complete?<small>{step.earnedAt?"Earned "+earnedDate(step.earnedAt):"Requirement met"}</small>:<><small>{count(Math.min(step.value,step.target))} / {count(step.target)} {step.unit}</small><progress aria-label={step.title+" progress"} value={Math.min(step.value,step.target)} max={step.target}/>{step.verification&&<small className={styles.verification}>{step.verification}</small>}</>}</div>
   </li>)}
  </ol>
  <div className={styles.finish} data-complete={seal.earned===seal.total}><PodscapeLineIcon name="trophy"/><div><strong>{seal.earned===seal.total?"Golden mastery seal earned":"Golden mastery seal"}</strong><p>{seal.earned===seal.total?"Every milestone completed.":"Complete every milestone to earn your golden seal."}</p></div></div>
 </div>;
}
function SealGrid({seals,onOpen}:{seals:Seal[];onOpen:(id:string,el:HTMLElement)=>void}){
 return <div className={styles.seals}>{seals.map(seal=><button type="button" key={seal.id} className={styles.seal} onClick={e=>onOpen(seal.id,e.currentTarget)} aria-label={seal.name+", "+seal.earned+" of "+seal.total+" milestones. View mastery path."}><Medallion seal={seal}/><strong title={seal.name}>{seal.name}</strong><small data-mastered={seal.earned===seal.total}>{seal.earned===seal.total?"Mastered":seal.earned+" / "+seal.total}</small></button>)}</div>;
}
function MilestoneGrid({steps,onOpen}:{steps:Step[];onOpen:(id:string,el:HTMLElement)=>void}){
 return <div className={styles.milestoneGrid}>{steps.map(step=><button type="button" className={styles.milestone} key={step.id} data-complete={step.complete} onClick={e=>onOpen(step.id,e.currentTarget)} aria-label={step.title+", "+(step.complete?"completed":"not yet completed")}><span className={styles.milestoneIcon}><PodscapeLineIcon name={step.complete?"trophy":"lock"}/></span><strong>{step.title}</strong><small>{step.complete?"Completed":step.holdDays!==undefined&&step.value>=step.target?"Holding · "+step.holdDays+"/7":count(Math.min(step.value,step.target))+" / "+count(step.target)}</small></button>)}</div>;
}
function MilestoneDetail({step}:{step:Step}){
 const value=step.complete?step.target:Math.min(step.value,step.target);
 return <div className={styles.milestoneDetail} data-complete={step.complete}>
  <span className={styles.detailIcon}><PodscapeLineIcon name={step.complete?"trophy":"lock"}/></span>
  <div className={styles.detailTitle}><h3>{step.title}</h3><span className={styles.detailStatus}>{step.complete?<><PodscapeLineIcon name="check"/> Achieved</>:"In progress"}</span></div>
  <p>{step.detail}</p>
  <div className={styles.detailProgress}><span>{count(value)} / {count(step.target)} {step.unit}</span><progress aria-label={step.title+" progress"} value={value} max={step.target}/></div>
  {step.verification&&<p className={styles.verification}>{step.verification}</p>}
  {step.earnedAt&&<small>Earned {earnedDate(step.earnedAt)}</small>}
 </div>;
}
const keeperGroups=[{id:"collection",name:"Colonies & collection"},{id:"care",name:"Care & breeding"},{id:"discovery",name:"Discovery"}] as const;
export default function AchievementPortal({exp,actualExp=exp,retirementExp=0,retirementUnavailable=false,seals,keeper,selected,query,partial,view=""}:{exp:number|null;actualExp?:number|null;retirementExp?:number;retirementUnavailable?:boolean;seals:Seal[];keeper:Step[];selected?:Seal;query:string;partial:boolean;view?:""|"collection"|"milestones"}){
 const prestige=exp===null?null:keeperPrestige(exp);
 const [panel,setPanel]=useState<Panel>(selected?{kind:"species",id:selected.id}:view==="collection"?{kind:"collection"}:view==="milestones"?{kind:"milestones"}:null);
 const [search,setSearch]=useState(query);
 const panelRef=useRef<HTMLDivElement>(null),origin=useRef<HTMLElement|null>(null),headerRef=useRef<HTMLDivElement>(null);
 const mastered=seals.filter(s=>s.earned===s.total).length;
 const selectedSeal=panel?.kind==="species"?seals.find(s=>s.id===panel.id):undefined;
 const selectedStep=panel?.kind==="keeper"?keeper.find(s=>s.id===panel.id):undefined;
 const visible=seals.filter(s=>s.name.toLowerCase().includes(search.trim().toLowerCase()));
 const panelKey=panel?panel.kind+("id" in panel?panel.id:""):"";
 function openPanel(next:NonNullable<Panel>,el:HTMLElement){
  if(!panel)origin.current=el;
  setPanel(next);
 }
 function closePanel(){
  setPanel(null);setSearch("");
  const url=new URL(window.location.href);if(url.searchParams.has("species")||url.searchParams.has("view")||url.searchParams.has("q")){for(const key of ["species","view","q"])url.searchParams.delete(key);window.history.replaceState(null,"",url);}
  requestAnimationFrame(()=>{if(origin.current?.isConnected){origin.current.focus({preventScroll:true});origin.current.scrollIntoView({block:"nearest"});}else headerRef.current?.scrollIntoView({block:"start"});origin.current=null;});
 }
 useEffect(()=>{
  if(!panelKey)return;
  const area=panelRef.current;
  area?.scrollIntoView({block:"start"});
  area?.querySelector<HTMLButtonElement>('button[aria-label="Close workflow"]')?.focus({preventScroll:true});
 },[panelKey]);
 const openSeal=(id:string,el:HTMLElement)=>openPanel({kind:"species",id},el);
 const openStep=(id:string,el:HTMLElement)=>openPanel({kind:"keeper",id},el);
 const empty=<div className={styles.empty}><PodscapeLineIcon name="leaf"/><strong>{search?"No matching seals":"Your mastery collection starts here"}</strong><p>{search?"Try another species name.":"Establish a colony to begin its mastery journey."}</p>{!search&&!partial&&<Link href="/keeper">My Colonies →</Link>}</div>;
 return <main className={styles.page}><div className={styles.wrap}>
  {partial&&<p className={styles.notice} role="status">Some progression data is temporarily unavailable. Reload to check again.</p>}
  <div ref={headerRef}><PortalShell title="My Progress" icon="achievement" search={null} shortcuts={null} className={styles.header}/></div>
  <section className={styles.keeper} aria-labelledby="keeper">
   <div className={styles.keeperMark}><PodscapeLineIcon name="achievement"/></div>
   <div className={styles.keeperCopy}><h2 id="keeper">{prestige?"Keeper Level "+prestige.level:"Keeper progression"}</h2>
    {prestige&&exp!==null?<><p>Molt {prestige.molt} · {count(exp)} lifetime EXP</p><progress aria-label="Level progress" value={prestige.cycleExp-prestige.levelStart} max={prestige.levelEnd-prestige.levelStart}/><small>{count(prestige.levelEnd-prestige.cycleExp)} EXP to {prestige.level===50?"next Molt":"level "+(prestige.level+1)}</small></>:<p>Lifetime EXP is temporarily unavailable.</p>}
    {retirementExp>0&&actualExp!==null&&<details className={styles.rebalance}><summary>Planned EXP cleanup: {count(retirementExp)} EXP</summary><p>Estimated balance after approved cleanup: {count(Math.max(0,actualExp-retirementExp))} EXP (Level {keeperPrestige(Math.max(0,actualExp-retirementExp)).level}). Your current earned balance is unchanged.</p></details>}
    {retirementUnavailable&&<small role="status">EXP cleanup estimate unavailable; showing your existing balance.</small>}
   </div>
  </section>
  {panel&&<div ref={panelRef} className={styles.inlinePanel}><PortalInlinePanel title={panel.kind==="species"?"Species mastery":panel.kind==="keeper"?"Keeper milestone":panel.kind==="collection"?"Mastery collection":"Keeper milestones"} onClose={closePanel}>
   {selectedSeal?<Path seal={selectedSeal}/>:selectedStep?<MilestoneDetail step={selectedStep}/>:panel.kind==="collection"?<>
    <div className={styles.search}><PodscapeLineIcon name="search"/><input type="search" aria-label="Find a mastery seal" placeholder="Find a mastery seal…" value={search} onChange={e=>setSearch(e.target.value)} maxLength={100}/>{search&&<button type="button" onClick={()=>setSearch("")} aria-label="Clear search"><PodscapeLineIcon name="close"/></button>}</div>
    <p className={styles.panelCount}>{mastered} of {seals.length} species mastered</p>{visible.length?<SealGrid seals={visible} onOpen={openSeal}/>:empty}
   </>:panel.kind==="milestones"?<div className={styles.keeperGroups}><p className={styles.panelCount}>{keeper.filter(s=>s.complete).length} of {keeper.length} milestones completed</p>{keeperGroups.map(group=>{const steps=keeper.filter(s=>s.group===group.id).sort((a,b)=>a.target-b.target);return steps.length?<section key={group.id} className={styles.keeperGroup}><h3>{group.name}</h3><MilestoneGrid steps={steps} onOpen={openStep}/></section>:null})}</div>:null}
  </PortalInlinePanel></div>}
  <div hidden={!!panel} className={styles.overview}>
   <section className={styles.album} id="mastery" aria-labelledby="mastery-title">
    <div className={styles.sectionHead}><h2 id="mastery-title">Mastery collection</h2><span>{mastered} / {seals.length} mastered</span></div>
    {seals.length?<SealGrid seals={seals.slice(0,8)} onOpen={openSeal}/>:empty}
    {seals.length>8&&<button type="button" className={styles.viewAll} onClick={e=>openPanel({kind:"collection"},e.currentTarget)}>View all {seals.length} species <PodscapeLineIcon name="arrow-right"/></button>}
   </section>
   <section className={styles.milestones} aria-labelledby="milestones-title">
    <div className={styles.sectionHead}><h2 id="milestones-title">Keeper milestones</h2><span>{keeper.filter(s=>s.complete).length} / {keeper.length}</span></div>
    <MilestoneGrid steps={keeper.slice(0,4)} onOpen={openStep}/>
    {keeper.length>4&&<button type="button" className={styles.viewAll} onClick={e=>openPanel({kind:"milestones"},e.currentTarget)}>View all milestones <PodscapeLineIcon name="arrow-right"/></button>}
   </section>
  </div>
 </div></main>;
}
