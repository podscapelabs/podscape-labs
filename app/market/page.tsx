import {redirect} from "next/navigation";
import {getSpeciesRecords} from "@/lib/species-store";
export default async function MarketPage({searchParams}:{searchParams:Promise<{species?:string}>}){
 const {species}=await searchParams;
 if(species){const record=(await getSpeciesRecords()).find(r=>r.id===species&&!r.archivedAt&&r.status==="published"&&r.kind==="species");if(record)redirect("/ledger/"+encodeURIComponent(record.slug));}
 redirect("/ledger");
}
