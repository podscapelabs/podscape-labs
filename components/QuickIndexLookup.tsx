"use client";

import {useMemo, useState, type ReactNode} from "react";
import {isSpeciesRecordActive, speciesDisplayName, speciesOrganismGroup, speciesScientificName, type SpeciesRecord} from "@/data/species";
import {MoistureAndHumidityWidget} from "./SpeciesResearchWidgets";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./InteractiveWidgets.module.css";

const topics = ["Moisture gradient", "Temperature", "Ventilation", "Substrate", "Feeding"] as const;
type Topic = typeof topics[number];

function words(text: string) {
  return text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) || [];
}

// Suggestions accept up to two spelling edits. The keeper selects the species explicitly.
function similar(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 2) return false;
  let row = Array.from({length: b.length + 1}, (_, i) => i);
  for (const ch of a) {
    const next = [row[0] + 1];
    for (let i = 0; i < b.length; i++) {
      next.push(Math.min(next[i] + 1, row[i + 1] + 1, row[i] + Number(ch !== b[i])));
    }
    row = next;
  }
  return row[b.length] <= (a.length >= 5 ? 2 : 1);
}

function CareAnswer({record, topic}: {record: SpeciesRecord; topic: Topic}) {
  const missing = <p>This Index profile has no entry for {topic.toLowerCase()} yet.</p>;
  if (topic === "Moisture gradient") {
    const legacy = [record.moisture, record.moistureNote].filter(Boolean).join(" · ");
    return <MoistureAndHumidityWidget record={record} empty={legacy ? <p>{legacy}</p> : missing}/>;
  }
  if (topic === "Feeding" && record.organismGroup !== "springtail") return <div><ul>{["Leaf litter","Decaying wood","Protein","Calcium"].map(food=><li key={food}>{food}</li>)}</ul><a href={"/ledger/"+record.slug}>Species profile →</a></div>;
  const fields = {
    Temperature: [record.temperature, record.temperatureNote],
    Ventilation: [record.ventilation, record.ventilationNote],
    Substrate: [record.substrate, record.substrateDepth],
    Feeding: [record.stapleDiet || record.feeding, record.proteinGuidance, record.calciumGuidance, record.dietaryCautions]
  };
  const values = [...new Set(fields[topic].map(value => value?.trim()).filter(Boolean))];
  return values.length ? <div>{values.map(value => <p key={value}>{value}</p>)}</div> : missing;
}

export function IndexSpeciesPicker({records, children, initialId="", onSelect}: {records: SpeciesRecord[]; children: (record?: SpeciesRecord) => ReactNode; initialId?:string; onSelect?:(record?:SpeciesRecord)=>void}) {
  const [query, setQuery] = useState(()=>{const record=records.find(r=>r.id===initialId);return record?speciesDisplayName(record):""});
  const [selectedId, setSelectedId] = useState(initialId);
  const catalogue = useMemo(() => records
    .filter(r => r.kind === "species" && r.status === "published" && isSpeciesRecordActive(r))
    .map(record => ({
      record,
      names: words([record.commonName, record.scientificName, record.morph, record.genus, record.species, record.taxonomicSynonyms].join(" ")),
      group: speciesOrganismGroup(record)
    }))
    .sort((a, b) => speciesDisplayName(a.record).localeCompare(speciesDisplayName(b.record))), [records]);
  const selected = catalogue.find(entry => entry.record.id === selectedId)?.record;
  const tokens = words(query);
  const group = tokens.find(token => ["isopod", "isopods", "springtail", "springtails"].includes(token));
  const terms = tokens.filter(token => token !== group);
  const candidates = catalogue.filter(entry => !group || group.startsWith(entry.group));
  const exact = candidates.filter(entry => terms.every(term => entry.names.some(word => word.includes(term))));
  const suggested = tokens.length > 0 && exact.length === 0;
  const matches = suggested ? candidates.filter(entry => terms.every(term => entry.names.some(word => word.includes(term) || similar(term, word)))) : exact;
  return <>
    <input type="search" aria-label="Search the species Index" placeholder="Search a species or morph…" maxLength={80}
      value={query} onChange={event => { setQuery(event.target.value); setSelectedId(""); onSelect?.(); }}/>
    {selected ? <>
      <small>{speciesScientificName(selected)}</small>
    </> : tokens.length > 0 ? <>
      {suggested && matches.length > 0 && <small>Similar names</small>}
      {matches.slice(0, 6).map(({record}) => <button key={record.id} type="button" onClick={() => {
        setSelectedId(record.id); setQuery(speciesDisplayName(record)); onSelect?.(record);
      }}>{speciesDisplayName(record)} · {speciesScientificName(record)}</button>)}
      {matches.length > 6 && <small>Showing 6 of {matches.length}. Type more to narrow the list.</small>}
      {matches.length === 0 && <p role="status">No matching Index profiles.</p>}
    </> : null}
    {children(selected)}
  </>;
}

export function QuickIndexLookup({records}: {records: SpeciesRecord[]}) {
  const [topic, setTopic] = useState<Topic>("Moisture gradient");
  return <section className={styles.panel} aria-label="Quick Index Lookup">
    <header><h2>Quick Index Lookup</h2><PodscapeLineIcon name="search"/></header>
    <IndexSpeciesPicker records={records}>{selected => selected && <>
      <select aria-label="Care detail" value={topic} onChange={event => setTopic(event.target.value as Topic)}>
        {topics.map(item => <option key={item}>{item}</option>)}
      </select>
      <div aria-live="polite"><CareAnswer record={selected} topic={topic}/></div>
    </>}</IndexSpeciesPicker>
  </section>;
}
