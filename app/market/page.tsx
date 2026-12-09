import {getSpeciesRecords} from "@/lib/species-store";
import {PlatformShell} from "@/components/PlatformShell";
import {customerSupabase} from "@/lib/customer-auth/server";
import MarketBrowser from "./market-browser";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape"};
export default async function MarketPage({searchParams}:{searchParams:Promise<{species?:string}>}){
 const db=await customerSupabase();
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 const records=(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species").map(({id,commonName,scientificName,morph})=>({id,commonName,scientificName,morph}));
 const requested=(await searchParams).species;
 return <PlatformShell><MarketBrowser records={records} initialSpecies={records.some(r=>r.id===requested)?requested:""} scope={user?.id||"guest"}/></PlatformShell>;
}
