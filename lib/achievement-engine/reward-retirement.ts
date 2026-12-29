// This policy is derived from the eight species and sixteen keeper milestones.
// Forecast using actual ledger entries, never the current catalogue's reward values.
export type RewardEvent={event_key:string;exp_delta:number|string;source:string};
const direct=new Set(["breeding_first","ledger_fifty_species","keeper_first_care","care_seven_days",
 "milestone:active_colony_count:account:1","milestone:active_colony_count:account:5","milestone:active_colony_count:account:10",
 "milestone:active_species_diversity:account:5","milestone:active_species_diversity:account:10","milestone:active_species_diversity:account:25","milestone:active_species_diversity:account:50",
 "milestone:collection_population:account:100","milestone:collection_population:account:500","milestone:collection_population:account:1000","milestone:care_days:account:30","milestone:care_days:account:90"]);
const aliases:Record<string,string>={keeper_first_enclosure:"milestone:active_colony_count:account:1",keeper_five_enclosures:"milestone:active_colony_count:account:5"};
const adjustmentPrefix="achievement-retirement:v1:";
export function achievementKey(eventKey:string):string|null{
 if(eventKey.startsWith("achievement:"))return eventKey.slice("achievement:".length);
 if(eventKey.startsWith("achievement-rebalance:"))return eventKey.slice("achievement-rebalance:".length).replace(/:\d+$/,"");
 return null;
}
export function rewardFits(key:string,awarded:ReadonlySet<string>):boolean{
 if(direct.has(key))return true;
 if(Object.hasOwn(aliases,key))return !awarded.has(aliases[key]);
 return /^milestone:species_population:[^:]+:(10|25|50|100)$/.test(key)
  ||/^milestone:species_longevity:[^:]+:(90|365)$/.test(key)
  ||/^milestone:species_breeding:[^:]+:1$/.test(key);
}
export function forecastRetirement(balance:number,events:RewardEvent[]){
 const ledger=events.reduce((sum,e)=>sum+Number(e.exp_delta),0);
 if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(ledger)||ledger!==balance)
  return {projected:balance,retiredExp:0,balanced:false};
 const awarded=new Set(events.flatMap(e=>{const k=achievementKey(e.event_key);return k?[k]:[]}));
 const corrected=new Set(events.filter(e=>e.source==="achievement-retirement"&&Number(e.exp_delta)<=0&&e.event_key.startsWith(adjustmentPrefix)).map(e=>e.event_key.slice(adjustmentPrefix.length)));
 let retiredExp=0;
 for(const e of events){
  const key=achievementKey(e.event_key);
  if(key!==null&&!rewardFits(key,awarded)&&!corrected.has(e.event_key))retiredExp+=Math.max(0,Number(e.exp_delta));
 }
 if(retiredExp>balance)return {projected:balance,retiredExp:0,balanced:false};
 return {projected:balance-retiredExp,retiredExp,balanced:true};
}
