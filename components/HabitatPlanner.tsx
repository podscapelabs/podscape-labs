"use client";

import Link from "next/link";
import type {SpeciesRecord} from "@/data/species";
import {IndexSpeciesPicker} from "./QuickIndexLookup";
import {SubstrateCalculatorWidget} from "./InteractiveWidgets";
import {MoistureAndHumidityWidget} from "./SpeciesResearchWidgets";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./InteractiveWidgets.module.css";

export function HabitatPlanner({records}: {records: SpeciesRecord[]}) {
  return <section className={styles.panel} aria-label="Habitat Planner">
    <header><h2>Habitat Planner</h2><PodscapeLineIcon name="jar"/></header>
    <IndexSpeciesPicker records={records}>{species => <>
    <SubstrateCalculatorWidget indexDepth={species ? species.substrateDepth?.trim() || "" : null}/>
    {species && <>
      <dl>
        {Object.entries({
          Substrate: species.substrate,
          Ventilation: [species.ventilation, species.ventilationNote].filter(Boolean).join(" · "),
          Temperature: [species.temperature, species.temperatureNote].filter(Boolean).join(" · "),
          "Enclosure guidance": species.enclosureGuidance
        }).map(([label, value]) => <div key={label}><dt><strong>{label}</strong></dt><dd>{value?.trim() || "Not listed in the Index."}</dd></div>)}
      </dl>
      <MoistureAndHumidityWidget record={species} empty={<p>Moisture: {[species.moisture, species.moistureNote].filter(Boolean).join(" · ") || "Not listed in the Index."}</p>}/>
      <Link href={"/keeper/new?species="+encodeURIComponent(species.id)}>Add bin for {species.commonName || species.scientificName} →</Link>
    </>}
    </>}</IndexSpeciesPicker>
  </section>;
}
