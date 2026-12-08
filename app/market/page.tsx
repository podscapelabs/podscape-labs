import {getSpeciesRecords} from "@/lib/species-store";
import {PortalShell} from "@/components/PortalShell";
import MarketBrowser from "./market-browser";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape"};
export default async function MarketPage(){
 const records=(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species").map(({id,commonName,scientificName,morph})=>({id,commonName,scientificName,morph}));
 return <main className="admin-shell"><PortalShell title="Market Insights" icon="shop" description="Explore verified retail asking prices by species and region." search={null} shortcuts={null}/><MarketBrowser records={records}/></main>;
}
