import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type PhotoAccess = "approved" | "moderator" | `owner:${string}`;

// Callers verify the photo is visible before looking up its link. Scope
// private links by viewer and keep their existing five-minute lifetime.
const signPhoto = unstable_cache(
  async (_project: string, path: string, access: PhotoAccess, _window: number) => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error("Photo storage unavailable");
    const { data, error } = await db.storage.from("member-species-photos")
      .createSignedUrl(path, access === "approved" ? 3600 : 300);
    if (error || !data?.signedUrl) throw new Error("Photo signing failed");
    return data.signedUrl;
  },
  ["member-photo-link-v1"],
  { revalidate: 3600 }
);

export async function memberPhotoLink(path: string, access: PhotoAccess): Promise<string> {
  // The window is part of the cache key. A stale entry can never supply a
  // link from an earlier window, even while Next is revalidating it.
  const windowMs = (access === "approved" ? 55 : 4) * 60_000;
  try {
    return await signPhoto(process.env.SUPABASE_URL || "", path, access, Math.floor(Date.now() / windowMs));
  } catch {
    return "";
  }
}

export async function approvedPhotoLinks(paths: string[]): Promise<Map<string,string>> {
  const unique = [...new Set(paths)];
  const links = new Map<string,string>();
  for (let start = 0; start < unique.length; start += 12) {
    await Promise.all(unique.slice(start, start + 12).map(async path => {
      links.set(path, await memberPhotoLink(path, "approved"));
    }));
  }
  return links;
}
