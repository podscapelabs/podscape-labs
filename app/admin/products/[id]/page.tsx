import {officialPhotoLibrary} from "@/lib/official-media";
import Link from "next/link";
import {OwnerDeskHeader} from "@/components/OwnerDeskFoundation";
import { notFound, redirect } from "next/navigation";
import { ProductEditor } from "@/components/ProductEditor";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getProductManagementData, getProductRecords } from "@/lib/product-store";
import {approvedReferenceImage} from "@/lib/product-reference-images";
import { getSpeciesRecords } from "@/lib/species-store";
import styles from "../products.module.css";

export const dynamic = "force-dynamic";

export default async function ProductEditorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; created?: string; error?: string }> }) {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const [{ id }, messageParams, products, speciesRecords] = await Promise.all([params, searchParams, getProductRecords(), getSpeciesRecords()]);
  const product = products.find((record) => record.id === decodeURIComponent(id));
  if (!product) notFound();
  const management = await getProductManagementData(product);

  return <main className={`admin-shell ${styles.shell}`}>
    <OwnerDeskHeader area="Commerce / Editor" title={product.title} description={"Last saved "+new Date(product.updatedAt).toLocaleString("en-CA",{dateStyle:"medium",timeStyle:"short"})} icon="shop" backHref="/admin/products" backLabel="Product Desk" actions={[{href:"/shop/"+product.slug,label:"Preview listing",icon:"shop",external:true}]} aside={<div className={styles.editorActions}><button type="submit" form="product-editor-form">Save product</button></div>}/>
    <ProductEditor officialPhotos={officialPhotoLibrary(speciesRecords,products)} product={product} speciesOptions={speciesRecords.filter((record) => record.kind === "species" && !record.archivedAt).map((record) => ({ id: record.id, commonName: record.commonName, scientificName: record.scientificName, genus: record.genus, species: record.species, morph: record.morph, summary: record.summary, referenceImage: approvedReferenceImage(record) }))} variants={management.variants} adjustments={management.adjustments} normalized={management.normalized} saved={Boolean(messageParams.saved)} created={Boolean(messageParams.created)} error={messageParams.error} />
  </main>;
}
