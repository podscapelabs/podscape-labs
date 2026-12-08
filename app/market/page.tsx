import {getSpeciesRecords} from "@/lib/species-store";
import {PlatformShell} from "@/components/PlatformShell";
import {customerSupabase} from "@/lib/customer-auth/server";
import {PortalShell} from "@/components/PortalShell";
import MarketBrowser from "./market-browser";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape"};
export default async function MarketPage(){
 const db=await customerSupabase();
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 const records=(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species").map(({id,commonName,scientificName,morph})=>({id,commonName,scientificName,morph}));
 return <PlatformShell><main className="admin-shell"><PortalShell title="Market Insights" icon="shop" description="Explore verified retail asking prices by species and region." search={null} shortcuts={null}/><MarketBrowser records={records} scope={user?.id||"guest"}/></main></PlatformShell>;
}
