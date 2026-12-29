export const routineCareTasks=[{label:"Misted",kind:"maintenance",icon:"droplet"},{label:"Fed",kind:"feeding",icon:"jar"},{label:"Spot cleaned",kind:"maintenance",icon:"bin"},{label:"Leaf litter added",kind:"maintenance",icon:"leaf"}] as const;
export const inspectionLabel="Inspected · No care";
export const careTasks=[...routineCareTasks,{label:inspectionLabel,kind:"observation",icon:"search"}] as const;
export const MAX_CARE_ENTRIES=500;
export type RoutineCareEntry={binId:string;label:(typeof routineCareTasks)[number]["label"]};
export function availableCareTargets(ids:string[],label:string,logged:string[]){
 const recorded=new Set(logged);
 return [...new Set(ids)].filter(id=>!recorded.has(label+":"+id)&&(label===inspectionLabel?!routineCareTasks.some(task=>recorded.has(task.label+":"+id)):!recorded.has(inspectionLabel+":"+id)));
}
export function planRoutineCare(ids:string[],logged:string[]):RoutineCareEntry[]{
 return routineCareTasks.flatMap(task=>availableCareTargets(ids,task.label,logged).map(binId=>({binId,label:task.label})));
}
