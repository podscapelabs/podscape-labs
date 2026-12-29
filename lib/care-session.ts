export type CareSessionFilter="all"|"due"|"logged";
export function loggedBins(keys:readonly string[]):Set<string>{
 return new Set(keys.map(key=>key.slice(key.lastIndexOf(":")+1)).filter(Boolean));
}
export function careSessionMatches(filter:CareSessionFilter,logged:boolean,days:number|null){
 return filter==="all"||filter==="logged"&&logged||filter==="due"&&days!==null&&days<=0;
}
export function careSessionDueLabel(days:number|null){
 return days===null?"No dated schedule":days<0?Math.abs(days)+"d overdue":days===0?"Due today":"In "+days+"d";
}
