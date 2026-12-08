import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../data/achievement-catalog.ts", import.meta.url), "utf8");
const entries = [...source.matchAll(/["']?key["']?\s*:\s*"([^"]+)"\s*,\s*["']?title["']?\s*:\s*"([^"]+)"/g)];
const expected = [...source.matchAll(/["']?key["']?\s*:\s*"/g)].length;
if (!entries.length || entries.length !== expected) throw new Error("Catalogue parser coverage mismatch");
const normalize = s => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const keys = new Set(), titles = new Map();
for (const [,key,title] of entries) {
 if (keys.has(key)) throw new Error("Duplicate achievement key: "+key);
 keys.add(key);
 const normalized = normalize(title);
 if (!normalized || titles.has(normalized)) throw new Error("Duplicate or empty achievement title: "+title);
 titles.set(normalized,key);
}
console.log("Audited "+entries.length+" static achievement names.");
