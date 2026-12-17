"use server";
import {revalidatePath} from "next/cache";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {getSpeciesRecords} from "@/lib/species-store";
import {getWritableSupabaseAdmin} from "@/lib/supabase-admin";
import {reviewSpeciesResearch,researchReviewDigest} from "@/lib/combined-species-review";

export async function saveCombinedResearch(id: string, version: string, raw: string, replace: boolean, reviewed: boolean, digest: string) {
  if (!(await isAdminAuthenticated()) || reviewed !== true) throw Error("Owner evidence review required.");
  const records = await getSpeciesRecords();
  const record = records.find(r => r.id === id);
  if (!record || record.updatedAt !== version) throw Error("Record changed. Refresh and review again.");
  const review = reviewSpeciesResearch(raw, record, replace === true);
  if (await researchReviewDigest(review) !== digest) throw Error("Eligible evidence changed. Validate and review again.");
  const {next,care,claims,rows} = review;
  const normalize = (value: string | undefined) => (value || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
  if (next.slug !== record.slug || next.commonName !== record.commonName || next.scientificName !== record.scientificName || next.morph !== record.morph) {
    const duplicate = records.find(r => r.id !== id && (r.slug === next.slug || (normalize(r.scientificName) === normalize(next.scientificName) && normalize(r.morph) === normalize(next.morph) && !!normalize(next.scientificName))));
    if (duplicate) throw Error("Possible duplicate: "+(duplicate.commonName || duplicate.slug)+". Review the existing record before importing.");
  }
  if (!care.length && !claims.length && !rows.length) throw Error("No eligible changes.");
  const db = getWritableSupabaseAdmin();
  if (!db) throw Error("The database is unavailable.");
  const {error} = await db.rpc("save_combined_species_research", {
    p_id: id, p_expected: version,
    p_record: care.length || claims.length ? {...next, updatedAt: new Date().toISOString()} : null,
    p_rows: rows
  });
  if (error) throw Error(error.code === "40001" ? "Record changed. Refresh and review again." : "Combined save failed. Your input is retained.");
  for (const path of ["/admin/species","/ledger","/ledger/"+record.slug,"/ledger/"+next.slug,"/search","/account/owner-tools/market-insights"]) revalidatePath(path);
  return "Saved "+care.length+" care fields, "+claims.length+" identification claims and "+rows.length+" reviewed listings.";
}
