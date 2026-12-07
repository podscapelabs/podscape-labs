"use client";
import {IndexSpeciesPicker} from "./QuickIndexLookup";
import {fulfillSpeciesRequest} from "@/app/ledger/requests/actions";
import type {SpeciesRecord} from "@/data/species";
export function FulfillSpeciesRequest({id,records}:{id:string;records:SpeciesRecord[]}){
return <form action={fulfillSpeciesRequest}><input type="hidden" name="id" value={id}/><IndexSpeciesPicker records={records}>{selected=><><input type="hidden" name="slug" value={selected?.slug||""}/><small>Notify members with matching pending requests.</small><button disabled={!selected} type="submit">Fulfill and notify</button></>}</IndexSpeciesPicker></form>
}
