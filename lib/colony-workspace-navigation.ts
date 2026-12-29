export type ColonyDirectoryTask="care"|"population";
export function resolveColonyDirectoryTask(workflow?:string):ColonyDirectoryTask|undefined{
 if(workflow==="care"||workflow==="bulk")return "care";
 if(workflow==="population")return "population";
}
export const COLONY_WORKSPACE_HREFS={
 bins:"/keeper/collection?view=active",
 care:"/keeper/collection?view=active&workflow=care",
 bulk:"/keeper/collection?view=active&workflow=bulk",
 population:"/keeper/collection?view=active&workflow=population",
 add:"/keeper/new",
} as const;
export function addBinHref(species?:string){
 return COLONY_WORKSPACE_HREFS.add+(species?"?species="+encodeURIComponent(species):"");
}

/** Open the shared active-bin selection mode, optionally carrying one bin across. */
export function careSelectionHref(binId?:string){
 return COLONY_WORKSPACE_HREFS.care+(binId?"&selectedBin="+encodeURIComponent(binId):"");
}
export function resolveCareSelection(binId:unknown,bins:readonly {id:string;isArchived:boolean}[]):string|undefined{
 return typeof binId==="string"&&bins.some(bin=>bin.id===binId&&!bin.isArchived)?binId:undefined;
}
