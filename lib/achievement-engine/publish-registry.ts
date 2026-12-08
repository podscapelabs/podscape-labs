import {registryBatches,type RegistrySubject} from "./registry";
type Batch=ReturnType<typeof registryBatches> extends Generator<infer T> ? T : never;
type SearchRow={achievement_key:string;search_text:string};
export type RegistryWriter={
 insertMissing:(rows:Batch)=>Promise<void>;
 refreshSearch:(rows:SearchRow[])=>Promise<void>;
};
// Trusted server or maintenance job only. Refresh only search metadata;
// never reset reward amounts, enabled state or earned history.
export async function publishAchievementRegistry(subjects:Iterable<RegistrySubject>,writer:RegistryWriter){
 let processed=0,batches=0;
 for(const rows of registryBatches(subjects)){
  await writer.insertMissing(rows);
  await writer.refreshSearch(rows.map(({achievement_key,search_text})=>({achievement_key,search_text})));
  processed+=rows.length;batches++;
 }
 return {processed,batches};
}
