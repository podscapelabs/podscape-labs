"use client";
import Link from "next/link";
import {createSpeciesRecord} from "@/app/admin/species/actions";
import {fulfillSpeciesRequest} from "@/app/ledger/requests/actions";
import type {SpeciesRecord} from "@/data/species";
import {IndexSpeciesPicker} from "./QuickIndexLookup";

export function FulfillSpeciesRequest({id, name, records}:{id:string;name:string;records:SpeciesRecord[]}) {
  const linked = records.find(record => record.id === "species-"+id);
  return <>
    {linked ? <Link href={`/admin/species?record=${linked.id}&view=${linked.archivedAt?"archived":"active"}#species-workspace`}>Open {linked.catalogueNumber} in Species Desk</Link> :
      <form action={createSpeciesRecord}>
        <input type="hidden" name="requestId" value={id}/>
        <label>Organism group <select name="organismGroup" defaultValue={/\b(?:springtails?|collembola)\b/i.test(name)?"springtail":"isopod"}><option value="isopod">Isopod</option><option value="springtail">Springtail</option></select></label>
        <button type="submit">Start research</button>
      </form>}
    {linked?.status==="published" && !linked.archivedAt && linked.kind==="species" ? <form action={fulfillSpeciesRequest}>
      <input type="hidden" name="id" value={id}/>
      <input type="hidden" name="slug" value={linked.slug}/>
      <button type="submit">Fulfill with {linked.commonName} and notify</button>
    </form> : <details><summary>Fulfill with a published species</summary><form action={fulfillSpeciesRequest}>
      <input type="hidden" name="id" value={id}/>
      <IndexSpeciesPicker records={records.filter(record=>record.status==="published"&&!record.archivedAt&&record.kind==="species")}>{selected=><>
        <input type="hidden" name="slug" value={selected?.slug||""}/>
        <button disabled={!selected} type="submit">Fulfill and notify</button>
      </>}</IndexSpeciesPicker>
    </form></details>}
  </>;
}
