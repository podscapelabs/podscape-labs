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
