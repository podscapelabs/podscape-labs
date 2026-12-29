export type Observation={family_key:string;subject_id:string;observed:number|string};
export type Unlock={achievement_key:string;unlocked_at:string};
export type Colony={species_id:string;quantity:number;status:string;acquired_on:string|null;created_at:string;is_archived:boolean};
export type SpeciesArt={id:string;name:string;image:string|null;imagePositionX:number;imagePositionY:number;imageZoom:number};
export type Step={group?:"collection"|"care"|"discovery";id:string;title:string;detail:string;complete:boolean;value:number;target:number;unit:string;earnedAt:string|null;verification?:string;holdDays?:number};
export type Seal=SpeciesArt & {steps:Step[];earned:number;total:number;keepingDays:number|null};
type Criterion={group?:Step["group"];family:string;target:number;title:string;detail:string;unit:string};
const speciesCriteria:Criterion[]=[
 {family:"first_colony",target:1,title:"First colony",detail:"Establish a colony of this species.",unit:"colony"},
 {family:"species_population",target:10,title:"Population of 10",detail:"Maintain at least 10 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {family:"species_population",target:25,title:"Population of 25",detail:"Maintain at least 25 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {family:"species_breeding",target:1,title:"First breeding observation",detail:"Record a breeding observation in an active colony added at least 7 days ago.",unit:"day"},
 {family:"species_longevity",target:90,title:"90 days of keeping",detail:"Keep an active colony in My Colonies for at least 90 days from its original added date.",unit:"days"},
 {family:"species_population",target:50,title:"Population of 50",detail:"Maintain at least 50 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {family:"species_population",target:100,title:"Population of 100",detail:"Maintain at least 100 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {family:"species_longevity",target:365,title:"One year of keeping",detail:"Keep an active colony in My Colonies for 365 days from its original added date.",unit:"days"},
];
const keeperCriteria:(Criterion & {legacy?:string[]})[]=[
 {group:"collection",family:"active_colony_count",target:1,title:"First colony",detail:"Establish your first colony.",unit:"colonies",legacy:["keeper_first_enclosure"]},
 {group:"collection",family:"active_colony_count",target:5,title:"Growing keeper",detail:"Keep five colonies.",unit:"colonies",legacy:["keeper_five_enclosures"]},
 {group:"collection",family:"active_species_diversity",target:10,title:"Ten species",detail:"Keep ten different species or morphs.",unit:"species"},
 {group:"collection",family:"collection_population",target:100,title:"A hundred little lives",detail:"Maintain 100 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {group:"care",family:"first_care",target:1,title:"First care",detail:"Record your first colony care activity.",unit:"day",legacy:["keeper_first_care","care_journal","care_seven_days"]},
 {group:"care",family:"care_days",target:7,title:"Week of care",detail:"Log care on seven distinct days.",unit:"days",legacy:["care_seven_days"]},
 {group:"care",family:"care_days",target:30,title:"Care dedication",detail:"Record care on 30 different days.",unit:"days"},
 {group:"care",family:"first_breeding",target:1,title:"New life",detail:"Record a breeding observation in an active colony added at least 7 days ago.",unit:"observation",legacy:["breeding_first","breeding_five"]},
 {group:"discovery",family:"index_views",target:50,title:"Index explorer",detail:"Explore 50 different Index profiles.",unit:"profiles",legacy:["ledger_fifty_species"]},
 {group:"collection",family:"active_species_diversity",target:25,title:"Collection keeper",detail:"Keep 25 different species or morphs.",unit:"species"},
 {group:"collection",family:"active_species_diversity",target:5,title:"Five species",detail:"Keep five different species or morphs.",unit:"species"},
 {group:"collection",family:"active_colony_count",target:10,title:"Ten colonies",detail:"Maintain ten active colonies.",unit:"colonies"},
 {group:"collection",family:"active_species_diversity",target:50,title:"Grand collection",detail:"Keep 50 different species or morphs.",unit:"species"},
 {group:"collection",family:"collection_population",target:500,title:"Five hundred little lives",detail:"Maintain 500 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {group:"collection",family:"collection_population",target:1000,title:"A thousand little lives",detail:"Maintain 1,000 individuals across active colonies for 7 consecutive days.",unit:"individuals"},
 {group:"care",family:"care_days",target:90,title:"Dedicated keeper",detail:"Record care on 90 different days.",unit:"days"},
];
const key=(f:string,s:string)=>JSON.stringify([f,s]);
const safe=(n:unknown)=>{const v=Number(n);return Number.isFinite(v)&&v>0?Math.floor(v):0};
const speciesFamilies=new Set(["species_population","species_longevity","species_breeding"]);
export function masteryAlbum({art,colonies,observations,unlocks,legacy,indexViews,asOf=new Date(),verifiedObservations=null}:{art:SpeciesArt[];colonies:Colony[];observations:Observation[];unlocks:Unlock[];legacy:Unlock[];indexViews:number;asOf?:Date;verifiedObservations?:Observation[]|null}){
 const metrics=new Map<string,number>();
 const verified=new Map<string,number>();
 for(const o of verifiedObservations??[]){const k=key(o.family_key,o.subject_id);verified.set(k,Math.max(verified.get(k)||0,safe(o.observed)));}
 const earned=new Map<string,{threshold:number;date:string}[]>();
 const subjects=new Set<string>();
 const keepingDays=new Map<string,number>();
 const today=Math.floor(asOf.getTime()/86400000);
 // The immutable original added date, not editable acquisition date. Calendar days in UTC.
 for(const c of colonies){
  if(c.is_archived||c.quantity<=0||c.status==="planning"||c.status==="no-longer-kept")continue;
  const added=Date.parse(c.created_at);
  if(!Number.isFinite(added)||added>asOf.getTime())continue;
  const days=today-Math.floor(added/86400000);
  keepingDays.set(c.species_id,Math.max(keepingDays.get(c.species_id)??0,days));
  subjects.add(c.species_id);
 }
 // The live RPC still uses acquisition date until approved cutover; never mix clocks.
 for(const [id,days] of keepingDays)metrics.set(key("species_longevity",id),days);
 for(const o of observations){
  if(o.family_key==="species_longevity")continue;
  const k=key(o.family_key,o.subject_id);
  metrics.set(k,Math.max(metrics.get(k)||0,safe(o.observed)));
  if(speciesFamilies.has(o.family_key)&&safe(o.observed)>0)subjects.add(o.subject_id);
 }
 for(const u of unlocks){
  const m=/^milestone:([^:]+):([^:]+):(\d+)$/.exec(u.achievement_key);
  if(!m)continue;
  let subject:string;try{subject=decodeURIComponent(m[2])}catch{continue}
  const threshold=safe(m[3]);if(!threshold)continue;
  const k=key(m[1],subject);earned.set(k,[...(earned.get(k)||[]),{threshold,date:u.unlocked_at}]);
  if(speciesFamilies.has(m[1]))subjects.add(subject);
 }
 const historical=new Set(colonies.filter(c=>c.status!=="planning"&&(c.quantity>0||!!c.acquired_on)).map(c=>c.species_id));
 historical.forEach(id=>subjects.add(id));
 const legacyDates=new Map(legacy.map(u=>[u.achievement_key,u.unlocked_at]));
 const earliest=(dates:string[])=>dates.filter(Boolean).sort()[0]||null;
 const evidence=(f:string,s:string,t:number)=>earliest((earned.get(key(f,s))||[]).filter(e=>e.threshold>=t).map(e=>e.date));
 const hasBreeding=[...subjects].some(id=>!!evidence("species_breeding",id,1)||(verified.get(key("species_breeding",id))||0)>0);
 function step(c:Criterion & {legacy?:string[]},subject:string):Step{
  let value=metrics.get(key(c.family,subject))||0;
  let date=evidence(c.family,subject,c.target);
  if(c.family==="first_colony"){
   const proof=speciesCriteria.filter(x=>speciesFamilies.has(x.family)).map(x=>evidence(x.family,subject,1)).filter((d):d is string=>!!d);
   date=earliest(proof);
   value=historical.has(subject)||date||["species_population","species_longevity"].some(f=>(metrics.get(key(f,subject))||0)>0)?1:0;
  }
  if(c.family==="first_care"){value=(verified.get(key("care_days","account"))||0)>0?1:0;date=evidence("care_days","account",1);}
  if(c.family==="index_views")value=safe(indexViews);
  if(c.family==="first_breeding")value=hasBreeding?1:0;
  if(c.legacy)date=earliest([...(date?[date]:[]),...c.legacy.map(k=>legacyDates.get(k)||"")]);
  const population=c.family==="species_population"||c.family==="collection_population";
  const activity=c.family==="care_days"||c.family==="first_care"||c.family==="species_breeding"||c.family==="first_breeding";
  if(c.family==="care_days"||c.family==="species_breeding")value=verified.get(key(c.family,subject))||0;
  const holdDays=population?Math.min(7,verified.get(key(c.family+"_hold:"+c.target,subject))||0):undefined;
  const complete=!!date||(population?(verified.get(key(c.family,subject))||0)>=c.target&&holdDays===7:value>=c.target);
  const verification=!complete&&(population||activity)?verifiedObservations===null?"Verified tracking starts at release.":population?(value<c.target?"Reach this population to start the 7-day timer.":(holdDays||0)+" / 7 consecutive days"):"Only server-recorded qualifying activity counts.":undefined;
  return {group:c.group,id:c.family+":"+c.target,title:c.title,detail:c.detail,complete,value,target:c.target,unit:c.unit,earnedAt:date,verification,holdDays};
 }
 const images=new Map(art.map(a=>[a.id,a]));
 const seals:Seal[]=[...subjects].filter(s=>s!=="account").map(id=>{
  const artwork=images.get(id)||{id,name:"Former species · "+id.slice(-6),image:null,imagePositionX:50,imagePositionY:50,imageZoom:1};
  const steps=speciesCriteria.map(c=>step(c,id));return {...artwork,steps,keepingDays:keepingDays.get(id)??null,earned:steps.filter(s=>s.complete).length,total:steps.length};
 }).sort((a,b)=>b.earned/b.total-a.earned/a.total||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 const keeper=keeperCriteria.map(c=>step(c,"account"));
 return {seals,keeper};
}
