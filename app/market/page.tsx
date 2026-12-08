import {getSpeciesRecords} from "@/lib/species-store";
import MarketBrowser from "./market-browser";
export const dynamic="force-dynamic";
export const metadata={title:"Market Insights | PodScape"};
export default async function MarketPage(){
 const records=(await getSpeciesRecords()).filter(r=>!r.archivedAt&&r.status==="published"&&r.kind==="species").map(({id,commonName,scientificName,morph})=>({id,commonName,scientificName,morph}));
 return <main className="admin-shell"><h1>Market Insights</h1><p>Explore verified retail asking prices by species and region.</p><MarketBrowser records={records}/></main>;
}
