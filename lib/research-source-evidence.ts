export type SourceAssessment={status:"supported"|"conflicting"|"manual-review";notes:string[]};
export function assessSourceExcerpt(excerpt:string,quantity:number,price:number,currency:string):SourceAssessment{
 const notes:string[]=[];
 const source=excerpt.normalize("NFKC").trim();
 if(!source||source.length>30000)return {status:"manual-review",notes:["Paste the relevant product or selected variant text."]};
 const counts=[...source.matchAll(/\b(\d+)\s*(?:count|ct\b|pcs\b|pieces?\b|isopods?\b|pods?\b|stück\b)|\b(?:pack|quantity|count|qty)\s*(?:of|:)?\s*(\d+)\b/gi)].map(m=>Number(m[1]||m[2]));
 const prices=[...source.matchAll(/(?:CAD|USD|GBP|EUR|AUD|PHP|THB|JPY|SGD|MYR)\s*(\d+(?:[.,]\d{1,2})?)/gi)].filter(m=>m[0].slice(0,3).toUpperCase()===currency).map(m=>Number(m[1].replace(",",".")));
 if(counts.length&&!counts.includes(quantity))notes.push("Excerpt contains quantities but not the selected quantity.");
 if(prices.length&&!prices.includes(price))notes.push("Excerpt contains explicit currency prices but not the selected price.");
 if(notes.length)return {status:"conflicting",notes};
 if(counts.includes(quantity)&&prices.includes(price)&&new Set(counts).size===1&&new Set(prices).size===1)return {status:"supported",notes:["Quantity and explicit currency price match the supplied excerpt. This is not independent website verification."]};
 return {status:"manual-review",notes:["Excerpt does not uniquely establish both quantity and currency price. Check the selected variant manually."]};
}
