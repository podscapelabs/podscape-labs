function normalizeSearch(value:string){
 return value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
/** Match every search term against one record's combined identifying fields. */
export function matchesColonySearch(query:string,fields:(string|null|undefined)[]){
 const terms=normalizeSearch(query).split(/\s+/).filter(Boolean);
 if(!terms.length)return true;
 const haystack=normalizeSearch(fields.filter(Boolean).join(" "));
 return terms.every(term=>haystack.includes(term));
}
