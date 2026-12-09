"use client";
import {useState} from "react";
import {IMPORT_RESEARCH_PROMPT} from "@/lib/species-quick-import";
import {IndexSpeciesPicker} from "./QuickIndexLookup";
import {fulfillSpeciesRequest} from "@/app/ledger/requests/actions";
import type {SpeciesRecord} from "@/data/species";
export function FulfillSpeciesRequest({id,records,requestName}:{id:string;records:SpeciesRecord[];requestName:string}){
const [status,setStatus]=useState("");
const prompt=IMPORT_RESEARCH_PROMPT+"\n\nRequested species or morph (member-provided identity; verify before researching): "+JSON.stringify(requestName);
return <><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setStatus("Research prompt copied.");}catch{setStatus("Clipboard unavailable. Select and copy the prompt below.");}}}>Copy research prompt</button>{status&&<p role="status">{status}</p>}{status.startsWith("Clipboard")&&<textarea readOnly rows={6} value={prompt} onFocus={e=>e.currentTarget.select()}/>}<form action={fulfillSpeciesRequest}><input type="hidden" name="id" value={id}/><IndexSpeciesPicker records={records}>{selected=><><input type="hidden" name="slug" value={selected?.slug||""}/><small>Notify members with matching pending requests.</small><button disabled={!selected} type="submit">Fulfill and notify</button></>}</IndexSpeciesPicker></form></>
}
