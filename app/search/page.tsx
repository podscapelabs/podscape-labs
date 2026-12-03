import type { Metadata } from "next";
import { PlatformPageHeader, PlatformShell } from "@/components/PlatformShell";
import { UniversalSearch } from "@/components/UniversalSearch";
import { isGuideActive } from "@/data/guides";
import { isSpeciesRecordActive } from "@/data/species";
import { isProductActive } from "@/data/products";
import { isLabRecordActive } from "@/data/lab";
import { getGuideRecords } from "@/lib/guide-store";
import { getSpeciesRecords } from "@/lib/species-store";
import { getProductRecords } from "@/lib/product-store";
import { getLabRecords } from "@/lib/lab-store";

export const metadata: Metadata = { title: "Search | Podscape Labs", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function SearchPage({ searchParams }: {searchParams: Promise<{q?:string}>}) { const {q = ""}=await searchParams; const [speciesRecords, guideRecords, productRecords, labRecords] = await Promise.all([getSpeciesRecords(), getGuideRecords(), getProductRecords(), getLabRecords()]); return <PlatformShell><PlatformPageHeader eyebrow="Search" title="Search PodScape" intro="Find species, guides, games, products and destinations." /><section className="v2-page-section"><div className="v2-container"><UniversalSearch initialQuery={typeof q==="string"?q.slice(0,120):""} speciesRecords={speciesRecords.filter(r=>isSpeciesRecordActive(r)&&r.status==="published"&&r.kind==="species")} guideRecords={guideRecords.filter(r=>isGuideActive(r)&&r.status==="published")} productRecords={productRecords.filter(r=>isProductActive(r)&&r.status==="published")} labRecords={labRecords.filter(r=>isLabRecordActive(r)&&r.status==="published")} /></div></section></PlatformShell>; }
