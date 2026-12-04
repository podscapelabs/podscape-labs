import type { Metadata } from "next";
import Link from "next/link";
import { PlatformShell } from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import { PodscapeLineIcon } from "@/components/PodscapeLineIcon";
import {PodBoundWorkspace} from "./PodBoundWorkspace";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getPodBoundCards,getPodBoundArtworkUrl} from "@/lib/podbound-cards";
import { getSpeciesRecords } from "@/lib/species-store";
import { getProductRecords } from "@/lib/product-store";
import { isSpeciesRecordActive, speciesDisplayName } from "@/data/species";
import { formatProductPrice } from "@/data/products";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "PodBound | A PodScape Labs Original",
  description: "Meet PodBound, an original isopod strategy card game. Explore the game, its artwork, the real species behind it, and the latest studio creations.",
};



export default async function PodBoundHome({searchParams}:{searchParams:Promise<{view?:string}>}) {
  const {view}=await searchParams;
  const [speciesRecords, productRecords,db,rawCards] = await Promise.all([getSpeciesRecords(), getProductRecords(),customerSupabase(),getPodBoundCards().catch(()=>null)]);
  const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
  const published=rawCards?.filter(c=>c.status==="published").sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at))??null;
  const artwork=(await Promise.all([...(published||[])].filter(c=>c.core_art_path).sort((a,b)=>Number(b.featured)-Number(a.featured)||Date.parse(b.updated_at)-Date.parse(a.updated_at)).slice(0,16).map(async c=>{const image=await getPodBoundArtworkUrl(c.core_art_path);return image?{id:c.id,title:c.title,image,alt:c.core_art_alt||c.title,artist:c.artist_name,href:"/podbound/cards/"+c.id}:null}))).filter((a):a is NonNullable<typeof a>=>a!==null);
  const linkedIds=new Set((published||[]).map(c=>c.species_record_id));
  const linkedSpecies=speciesRecords.filter(s=>s.kind==="species"&&isSpeciesRecordActive(s)&&s.status==="published"&&linkedIds.has(s.id)).map(s=>({id:s.id,title:speciesDisplayName(s),href:"/ledger/"+s.slug}));
  const podBoundProducts = productRecords.filter((product) =>
    !product.archivedAt && product.status === "published" &&
    (product.title.toLowerCase().includes("podbound") || product.tags.some((tag) => tag.toLowerCase().includes("podbound")))
  ).sort((a, b) => Number(b.featured) - Number(a.featured) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const product = podBoundProducts[0];

  return <PlatformShell><div className={styles.site}>
    <main className={styles.main}>
      <PortalShell title="PodBound" icon="podbound" description="Strategy, species and original card artwork." search={<form data-portal-search-field action="/podbound/cards" method="get" role="search" aria-label="Search PodBound cards"><PodscapeLineIcon name="search"/><input type="search" name="q" aria-label="Search PodBound cards" placeholder="Search cards…" maxLength={100}/><button type="submit" aria-label="Search cards"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="podbound" label="PodBound shortcuts" defaults={["game","cards","shop","ledger","arcade","fullshop"]} features={[
          {id:"game",label:"The Game",icon:"podbound",href:"/podbound?view=game#the-game"},
          {id:"cards",label:"Card Gallery",icon:"book",href:"/podbound/cards"},
          {id:"shop",label:"PodBound Shop",icon:"shop",href:"/shop?view=products&q=podbound"},
          {id:"ledger",label:"Real Species",icon:"leaf",href:"/ledger"},
          {id:"arcade",label:"Fun Zone",icon:"gamepad",href:"/fun-zone"},
          {id:"fullshop",label:"Explore Shop",icon:"shop",href:"/shop"},
          {id:"species",label:"Index",icon:"leaf",href:"/ledger"},
          {id:"puzzles",label:"Picture puzzles",icon:"grid",href:"/fun-zone/picture-puzzles"},
          {id:"progress",label:"My Progress",icon:"achievement",href:"/account/progress"},
          {id:"guides",label:"Care Guides",icon:"book",href:"/field-guide"}
        ]}/>}/>
      {view==="game"?<>
            <section id="the-game" className={styles.story} aria-labelledby="story-title">
        <p className={styles.smallLabel}>MEET THE GAME</p>
        <h2 id="story-title">A whole ecosystem in your hands.</h2>
        <p>In PodBound, the smallest creatures face big challenges. Choose your species, respond to the environment, and make every decision count. It is a tabletop strategy game with real isopod biology at its heart.</p>
        <span className={styles.storyFooter}><PodscapeLineIcon name="podbound" /> Created with curiosity at PodScape Labs.</span>
      </section>


      <nav className={styles.portalLinks}><Link href="/podbound">← PodBound portal</Link><Link href="/podbound/cards">Card catalogue →</Link></nav></>:<>
      <PodBoundWorkspace scope={user?.id||"guest"} cards={published?.map(c=>({id:c.id,title:c.title,category:c.category,set:c.set_name,updatedAt:c.updated_at}))??null} artwork={artwork} species={linkedSpecies} product={product?{title:product.title,href:"/shop/"+product.slug,price:formatProductPrice(product)+" CAD"}:null}/>
      <nav className={styles.portalLinks} aria-label="Explore PodBound"><Link href="/podbound/cards">Card catalogue <PodscapeLineIcon name="arrow-right"/></Link><Link href="/podbound?view=game#the-game">About the game <PodscapeLineIcon name="arrow-right"/></Link></nav></>}
    </main>
  </div></PlatformShell>;
}
