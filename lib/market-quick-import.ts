import {markets} from "@/lib/market-insights";
export const MARKET_PROMPT = `PodScape Market Insights Quick Import. Research the species I specify, one or many. Match exact scientific name and morph. Target 10 current retail listings from 5 independent vendors per country and culture size where possible. Use only actual accessible product evidence, original currency, exact quantity, actual observation timestamp. Include public classified fixed-price offers only when verified; for Kijiji include marketplaceSellerId from a stable verified seller profile identifier, never invent one. Exclude shipping, wholesale and mixed cultures. Never invent or substitute evidence. Perform live web research now. Open actual product pages and collect price, quantity, stock status and direct URL. Return every verified listing even if coverage targets are missed. Never return an empty batch as a successful import. Return JSON only, using this structure (repeat species and listings as needed):
{"schemaVersion":1,"species":[{"commonName":"","scientificName":"","morph":"","listings":[{"vendorName":"","vendorUrl":"","listingUrl":"","listingTitle":"","country":"CA","currency":"CAD","price":0,"quantity":0,"available":true,"retail":true,"observedAt":""}],"researchGaps":[]}]}
The zero values are placeholders, never submit them. Supported markets: `+Object.entries(markets).map(([c,v])=>c+" "+v).join(", ")+`. Report missing coverage in researchGaps as strings. Do not calculate averages. Omit unverifiable listings. Use actual ISO timestamps from the observation, not the current date for cached evidence. Do not infer stock from search snippets. For classified offers, verify the listing is active and the seller identifier is stable; omit unverifiable offers. No markdown or commentary.`;
type Identity={id:string;commonName:string;scientificName:string;morph:string};
export function parseMarketImport(raw:string,records:Identity[]){
 if(raw.length>500000)throw new Error("Maximum 500,000 characters");
 const input=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(input?.schemaVersion!==1||!Array.isArray(input.species)||!input.species.length||input.species.length>100)throw new Error("Expected schemaVersion 1 and 1–100 species");
 const norm=(s:unknown)=>typeof s==="string"?s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const url=(v:unknown)=>{if(typeof v!=="string"||v.length>2048)throw new Error("Invalid URL");const u=new URL(v);if(u.protocol!=="https:"||u.username||u.password||u.port)throw new Error("HTTPS URLs required");u.hash="";return u};
 const rows=[];const seen=new Set<string>();
 for(const s of input.species){
 const matches=records.filter(r=>norm(r.commonName)===norm(s.commonName)&&norm(r.scientificName)===norm(s.scientificName)&&norm(r.morph)===norm(s.morph)&&(!s.speciesId||r.id===s.speciesId));
 if(matches.length!==1)throw new Error("Unmatched or ambiguous Index identity: "+String(s.commonName));
 if(!Array.isArray(s.listings))throw new Error("Listings must be an array");
 for(const l of s.listings){
 if(rows.length>=1000)throw new Error("Maximum 1000 listings per import");
 if(typeof l.vendorName!=="string"||!l.vendorName.trim()||l.vendorName.length>150||typeof l.listingTitle!=="string"||!l.listingTitle.trim()||l.listingTitle.length>300||!Object.prototype.hasOwnProperty.call(markets,l.country)||markets[l.country as keyof typeof markets]!==l.currency||typeof l.price!=="number"||!Number.isFinite(l.price)||l.price<0.0001||l.price>=1e10||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>100000||typeof l.available!=="boolean"||l.retail!==true||typeof l.observedAt!=="string")throw new Error("Invalid listing for "+s.commonName);
 const date=Date.parse(l.observedAt);if(!Number.isFinite(date)||date>Date.now()||date<Date.now()-30*86400000)throw new Error("Observation must be within the past 30 days");
 const vendor=url(l.vendorUrl),listing=url(l.listingUrl);if(listing.pathname==="/"&&!listing.search)throw new Error("Direct product listing URL required");if(l.marketplaceSellerId!==undefined&&(typeof l.marketplaceSellerId!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(l.marketplaceSellerId)))throw new Error("Invalid marketplace seller identifier");const host=(u:URL)=>u.hostname.replace(/^www\./,"");if(host(vendor)!==host(listing))throw new Error("Vendor and listing host must match");
 const key=[host(vendor),l.country,listing.href,l.quantity].join("|");if(seen.has(key))throw new Error("Duplicate listing: "+l.listingTitle);seen.add(key);
 rows.push({species_id:matches[0].id,name:l.vendorName.trim(),vendor_key:host(vendor)==="kijiji.ca"&&typeof l.marketplaceSellerId==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(l.marketplaceSellerId)?host(vendor)+":"+l.marketplaceSellerId:host(vendor),country:l.country,currency:l.currency,feed_url:vendor.origin,listing_url:listing.href,title:l.listingTitle.trim(),price:l.price,quantity:l.quantity,available:l.available,observed_at:new Date(date).toISOString()});
 }}
 if(!rows.length)throw new Error("No pricing listings found in the pasted JSON. Research actual vendor prices and paste a batch containing at least one listing.");return rows;
}
