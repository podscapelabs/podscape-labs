import {PlatformShell} from "@/components/PlatformShell";
import {IdentifySpecies} from "@/components/IdentifySpecies";
import {getIndexDisplayRecords} from "@/lib/species-store";
import {getApprovedSpeciesThumbnails} from "@/lib/member-photo-gallery";
import {isSpeciesRecordActive,speciesDisplayName} from "@/data/species";
export const dynamic="force-dynamic";
export default async function IdentifyPage(){
 const records=(await getIndexDisplayRecords()).filter(r=>isSpeciesRecordActive(r)&&r.kind==="species"&&r.status==="published"&&r.identityStatus!=="unassigned");
 const thumbs=await getApprovedSpeciesThumbnails(records.filter(r=>!r.image).map(r=>r.id));
 return <PlatformShell><main><IdentifySpecies records={records.map(r=>({id:r.id,slug:r.slug,name:speciesDisplayName(r),scientificName:r.scientificName,image:r.image||thumbs[r.id]||null,organismGroup:r.organismGroup,identification:r.identification}))}/></main></PlatformShell>
}
