export function normalizeWidgetSearch(value:string):string{
 return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
export function widgetMatchesSearch(query:string,...fields:(string|null|undefined)[]):boolean{
 const words=normalizeWidgetSearch(query).split(/\s+/).filter(Boolean);
 const haystack=normalizeWidgetSearch(fields.filter(Boolean).join(" "));
 return words.every(word=>haystack.includes(word));
}
