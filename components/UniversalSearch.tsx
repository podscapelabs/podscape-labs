"use client";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { speciesDisplayName, speciesScientificName, type SpeciesRecord } from "@/data/species";
import type { GuideRecord } from "@/data/guides";
import type { LabRecord } from "@/data/lab";
import { formatProductPrice, type ProductRecord } from "@/data/products";
import { ARCADE_GAMES } from "@/lib/fun-zone-arcade";
import { navigationChoices } from "./navigation-customization";
import { PodscapeLineIcon, type PodscapeIconName } from "./PodscapeLineIcon";
import {PortalShell} from "./PortalShell";
import shell from "./PortalShell.module.css";
import styles from "./UniversalSearch.module.css";

type SearchRecord = { id: string; type: string; title: string; subtitle: string; keywords: string[]; href: string; icon: PodscapeIconName };

export function UniversalSearch({ speciesRecords, guideRecords, productRecords, labRecords, initialQuery = "" }: { speciesRecords: SpeciesRecord[]; guideRecords: GuideRecord[]; productRecords: ProductRecord[]; labRecords: LabRecord[]; initialQuery?: string }) {
  const records: SearchRecord[] = useMemo(() => [
    ...speciesRecords.map((item) => ({ id: item.id, type: "Species · Index", icon: "leaf" as const, title: speciesDisplayName(item), subtitle: speciesScientificName(item), keywords: [item.genus, item.species, item.morph, item.catalogueNumber, ...item.tags], href: `/ledger/${item.slug}` })),
    ...guideRecords.map((item) => ({ id: item.id, type: "Guide · Field Guide", icon: "book" as const, title: item.title, subtitle: item.summary, keywords: [item.category], href: `/field-guide/${item.slug}` })),
    ...productRecords.map((item) => ({ id: item.id, type: "Product · Shop", icon: "shop" as const, title: item.title, subtitle: `${item.summary} · ${formatProductPrice(item)}`, keywords: [item.category, ...item.tags], href: `/shop/${item.slug}` })),
    ...labRecords.map((item) => ({ id: item.id, type: "Update · From the Lab", icon: "news" as const, title: item.title, subtitle: item.summary, keywords: [item.category, ...item.tags], href: `/from-the-lab/${item.slug}` })),
    ...navigationChoices.filter(item=>!item.ownerOnly&&!item.planned&&!ARCADE_GAMES.some(game=>game.href===item.href)).map(item=>({id:item.id,type:"Destination",icon:item.icon,title:item.label,subtitle:item.description,keywords:[item.id,item.group],href:item.href})),
    ...ARCADE_GAMES.map(game=>({id:game.key,type:"Game · Fun Zone",icon:"gamepad" as const,title:game.title,subtitle:game.description,keywords:[game.category],href:game.href})),
  ], [guideRecords, labRecords, productRecords, speciesRecords]);
  const [query, setQuery] = useState(initialQuery); useEffect(()=>setQuery(initialQuery),[initialQuery]); const deferred = useDeferredValue(query.trim().toLowerCase());
  const results = useMemo(() => deferred ? records.filter((item) => `${item.title} ${item.subtitle} ${item.keywords.join(" ")}`.toLowerCase().includes(deferred)) : records.filter(item=>item.type==="Destination").slice(0,7), [deferred, records]);
  return <section className={styles.page}>
    <PortalShell title="Search PodScape" icon="search" search={
      <form className={shell.searchField} role="search" aria-label="Search PodScape" onSubmit={event=>{event.preventDefault();document.getElementById("universal-results")?.focus();}}>
        <PodscapeLineIcon name="search"/>
        <input id="universal-search" aria-label="Search species, guides, games and more" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search PodScape…" maxLength={120}/>
        {query?<button type="button" aria-label="Clear search" onClick={()=>setQuery("")}><PodscapeLineIcon name="close"/></button>:null}
        <button type="submit" aria-label="Show search results"><PodscapeLineIcon name="arrow-right"/></button>
      </form>
    } shortcuts={null}/>
    <div className={styles.resultsHeader}><h2 id="universal-results" tabIndex={-1}>{deferred?"Search results":"Explore PodScape"}</h2><span aria-live="polite">{deferred?results.length+" "+(results.length===1?"result":"results"):""}</span></div>
    {results.length?<div className={styles.results}>
      {results.map(item=>{
        const content=<><span className={styles.icon}><PodscapeLineIcon name={item.icon}/></span><span className={styles.copy}><small>{item.type}</small><strong>{item.title}</strong>{item.subtitle?<span>{item.subtitle}</span>:null}</span><PodscapeLineIcon name="arrow-right"/></>;
        return item.href.startsWith("http")?<a className={styles.result} href={item.href} target="_blank" rel="noreferrer" key={item.type+"-"+item.id}>{content}</a>:<Link className={styles.result} href={item.href} key={item.type+"-"+item.id}>{content}</Link>;
      })}
    </div>:<div className={styles.empty}><PodscapeLineIcon name="search"/><h3>No matches found</h3><p>Try a common name, scientific name or a different keyword.</p><button data-ps-action="secondary" type="button" onClick={()=>setQuery("")}>Clear search</button></div>}
  </section>;
}
