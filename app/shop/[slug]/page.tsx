import {PreferredPrice} from "@/components/PreferredPrice";
/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, PlatformShell } from "@/components/PlatformShell";
import { formatProductPrice, productAvailabilityLabel } from "@/data/products";
import {AddToPreviewCart} from "@/components/ShopPreviewCart";
import {customerSupabase} from "@/lib/customer-auth/server";
import { getProductRecord } from "@/lib/product-store";
import {withProductReferenceImages} from "@/lib/product-reference-images";
import { getSpeciesRecords } from "@/lib/species-store";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const product = await getProductRecord((await params).slug); return { title: product ? `${product.title} | Podscape Shop` : "Product | Podscape Shop", robots: { index: false, follow: false } }; }

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const original = await getProductRecord((await params).slug);
  if (!original) notFound();
  const speciesRecords=original.speciesRecordId?await getSpeciesRecords().catch(()=>[]):[];
  const product=withProductReferenceImages([original],speciesRecords)[0];
  const db=await customerSupabase();const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
  const linkedSpecies = product.speciesRecordId ? speciesRecords.find((record) => record.id === product.speciesRecordId && record.kind === "species" && !record.archivedAt) : null;
  return <PlatformShell><div className="v2-container v2-product-page"><Breadcrumbs items={[{ label: "Shop", href: "/shop" }, { label: product.title }]} /><section className="v2-product-hero"><div className="v2-product-detail-image">{product.image ? <img src={product.image} alt={product.imageAlt} style={{ objectPosition: `${product.imagePositionX}% ${product.imagePositionY}%`, transform: `scale(${product.imageZoom})` }} /> : <span><b>Product photograph</b><small>Owner upload pending</small></span>}</div><div className="v2-product-detail-copy"><p className="v2-label">{product.category} · {product.status === "draft" ? "Studio draft" : productAvailabilityLabel(product.availability)}</p><h1>{product.title}</h1>{!original.image&&product.image?<p className="v2-product-summary">PodScape Index reference photograph — not a photograph of the actual culture for sale.</p>:null}{linkedSpecies ? <p className="v2-product-summary"><i>{linkedSpecies.scientificName || "Scientific identification pending"}</i>{linkedSpecies.morph ? ` · ${linkedSpecies.morph}` : ""} · <Link href={`/ledger/${linkedSpecies.slug}`}>View Leaf Ledger profile →</Link></p> : null}<p className="v2-product-price"><PreferredPrice scope={user?.id||"guest"} amount={(product.variants?.some(v=>v.isActive)?Math.min(...product.variants.filter(v=>v.isActive).map(v=>v.priceCents)):product.priceCents)/100} currency={product.currency} original={formatProductPrice(product)} from={new Set(product.variants?.filter(v=>v.isActive).map(v=>v.priceCents)||[]).size>1}/></p><p className="v2-product-summary">{product.summary || "Product summary pending."}</p>{product.status==="published"&&!product.archivedAt&&product.availability==="in-stock"?<AddToPreviewCart scope={user?.id||"guest"} slug={product.slug} title={product.title} variants={(product.variants||[]).filter(v=>v.isActive).map(v=>({id:v.id,title:v.title}))}/>:<button className="v2-button v2-button-primary" type="button" disabled>Not available for cart</button>}<small>Shopify is not connected. This preview cannot accept orders or payment information.</small></div></section><section className="v2-product-information"><div><p className="v2-kicker">Product notes</p><h2>Made to be useful.</h2></div><div><p>{product.description || "The full product description will appear here once it is written in the owner studio."}</p>{product.materials ? <dl><dt>Materials or contents</dt><dd>{product.materials}</dd></dl> : null}{product.shippingNote ? <dl><dt>Shipping note</dt><dd>{product.shippingNote}</dd></dl> : null}</div></section><aside className="v2-shop-offline-note"><strong>Storefront preview only</strong><p>Product records, photographs, and presentation are active. Preview cart is device-local. Inventory syncing, checkout, payment, taxes, and order handling will be added through Shopify later.</p><Link href="/shop">Return to the Shop →</Link></aside></div></PlatformShell>;
}
