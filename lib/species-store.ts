import "server-only";
import { cache } from "react";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { isSpeciesRecordActive, type SpeciesRecord } from "@/data/species";
import { getSupabaseAdmin, getWritableSupabaseAdmin } from "@/lib/supabase-admin";

const recordsPath = path.join(process.cwd(), "data", "species-records.json");
const photoDirectory = path.join(process.cwd(), "public", "assets", "photos", "species-records");

function isSpeciesRecord(value: unknown): value is SpeciesRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<SpeciesRecord>;
  return typeof record.id === "string" && typeof record.slug === "string" && Array.isArray(record.tags);
}

async function getLocalSpeciesRecords() {
  const source = await readFile(recordsPath, "utf8");
  const parsed: unknown = JSON.parse(source);
  if (!Array.isArray(parsed) || !parsed.every(isSpeciesRecord)) throw new Error("Species records are not valid.");
  return parsed;
}

async function seedCloudRecords(records: SpeciesRecord[]) {
  const supabase = getWritableSupabaseAdmin();
  if (!supabase || records.length === 0) return;
  const { error } = await supabase.from("species_records").upsert(
    records.map((record) => ({
      id: record.id,
      slug: record.slug,
      record,
      updated_at: record.updatedAt,
    })),
    { onConflict: "id" },
  );
  if (error) throw new Error(`Unable to seed species records: ${error.message}`);
}

async function readSpeciesRecords(strict = false) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return getLocalSpeciesRecords();

  try {
    const records:unknown[] = [];
    const pageSize=500;
    for(let offset=0;;offset+=pageSize){
      const {data,error}=await supabase.from("species_records").select("record").order("id",{ascending:true}).range(offset,offset+pageSize-1);
      if(error)throw new Error(error.message);
      records.push(...(data||[]).map(row=>row.record as unknown));
      if((data||[]).length<pageSize)break;
    }
    if (!records.every(isSpeciesRecord)) throw new Error("Cloud species records are not valid.");
    if (records.length > 0) return records.sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)||a.id.localeCompare(b.id));
    if(strict)throw new Error("Cloud catalogue is empty; refusing to seed during a write.");

    const localRecords = await getLocalSpeciesRecords();
    await seedCloudRecords(localRecords);
    return localRecords;
  } catch (error) {
    if(strict)throw error;
    console.warn("Species cloud read failed; using the bundled catalogue.", error);
    return getLocalSpeciesRecords();
  }
}

// Deduplicate catalogue reads within a single server render only. Writes always read fresh.
const readSpeciesRecordsForRender = cache(readSpeciesRecords);
export async function getSpeciesRecords() {
  return (await readSpeciesRecordsForRender()).slice();
}

export async function getSpeciesRecord(slug: string) {
  const records = await getSpeciesRecords();
  return records.find((record) => record.slug === slug && isSpeciesRecordActive(record));
}

export async function replaceSpeciesRecord(nextRecord: SpeciesRecord, expectedUpdatedAt?:string) {
  const records = await readSpeciesRecords(true);
  const index = records.findIndex((record) => record.id === nextRecord.id);
  if (index === -1) throw new Error("Species record not found.");
  if(expectedUpdatedAt!==undefined&&records[index].updatedAt!==expectedUpdatedAt)throw new Error("Record changed since it was read. Reload and review before saving.");
  if (records.some((record, recordIndex) => recordIndex !== index && record.slug === nextRecord.slug)) {
    throw new Error("That URL slug is already in use.");
  }
  const supabase = getWritableSupabaseAdmin();
  if (supabase) {
    if(expectedUpdatedAt!==undefined){
      // PostgreSQL timestamps may retain microseconds while JSON timestamps use milliseconds.
      const {data:stored,error:readError}=await supabase.from("species_records").select("record,updated_at").eq("id",nextRecord.id).single();
      if(readError||!stored)throw new Error("Unable to verify the current cloud record.");
      if(stored.record.updatedAt!==expectedUpdatedAt)throw new Error("Record changed since it was read. Reload and review before saving.");
      const {data,error}=await supabase.from("species_records").update({slug:nextRecord.slug,record:nextRecord,updated_at:nextRecord.updatedAt}).eq("id",nextRecord.id).eq("updated_at",stored.updated_at).eq("record->>updatedAt",expectedUpdatedAt).select("id,record,updated_at");
      if(error)throw new Error(error.message);
      if(!data?.length)throw new Error("Record changed since it was read. Reload and review before saving.");
      if(data[0].record.updatedAt!==nextRecord.updatedAt)throw new Error("Cloud save could not be confirmed. Reload before retrying.");
      return;
    }
    const { error } = await supabase.from("species_records").upsert(
      { id: nextRecord.id, slug: nextRecord.slug, record: nextRecord, updated_at: nextRecord.updatedAt },
      { onConflict: "id" },
    );
    if (error) throw new Error(`Unable to save species record: ${error.message}`);
    return;
  }

  records[index] = nextRecord;
  await writeFile(recordsPath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
}

export async function appendSpeciesRecord(record: SpeciesRecord) {
  const supabase = getWritableSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from("species_records")
      .insert({ id: record.id, slug: record.slug, record, updated_at: record.updatedAt });
    if (error) throw new Error(`Unable to create species record: ${error.message}`);
    return;
  }

  const records = await getLocalSpeciesRecords();
  records.push(record);
  await writeFile(recordsPath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
}

export async function saveSpeciesPhoto(recordId: string, photo: File) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = extensions[photo.type];
  if (!extension) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (photo.size > 12 * 1024 * 1024) throw new Error("The photo must be smaller than 12 MB.");
  const safeId = recordId.replace(/[^a-zA-Z0-9-]/g, "");
  const filename = `${safeId}-${Date.now()}.${extension}`;
  const supabase = getWritableSupabaseAdmin();
  if (supabase) {
    const objectPath = `${safeId}/${filename}`;
    const { error } = await supabase.storage.from("species-photos").upload(objectPath, await photo.arrayBuffer(), {
      contentType: photo.type,
      upsert: false,
    });
    if (error) throw new Error(`Unable to upload photo: ${error.message}`);
    return supabase.storage.from("species-photos").getPublicUrl(objectPath).data.publicUrl;
  }

  await mkdir(photoDirectory, { recursive: true });
  await writeFile(path.join(photoDirectory, filename), Buffer.from(await photo.arrayBuffer()));
  return `/assets/photos/species-records/${filename}`;
}
