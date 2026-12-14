import {markets} from "@/lib/market-insights";
export const MARKET_PROMPT = `PodScape Market Insights Quick Import. Research the species I specify, one or many. Copy the supplied exact Index identity verbatim, including speciesId (from id), commonName, scientificName and morph. Search globally, vendor-first and species-first, including local-language names. Check registered vendors supplied below, specialist breeders, BCoMushi, Eddy Lopez, Tropical Isopods, Mike's Bug Box, Smug Bug, Josh's Frogs, Springtails.us, Isopod Keepers, InvertebrateSellers, MorphMarket and regional directories. These are discovery leads, not verified offers. Target at least 10 listings and 5 independent vendors per market, never stopping at these minimums. Return every verified offer, including markets with one vendor. Actively research retail listings for individual pods as well as pack sizes. Include true single-animal offers with quantity 1, and record a research gap when no single-pod offer is verified. For packs use the exact purchasable quantity. Set priceBasis to "pack" for the total asking price (default) or "perPod" only for an explicitly quoted unit price. For a per-pod quote with a required pack of 10, enter quantity 10 and the quoted unit price. Never create a second listing by dividing a pack total. Quantity is mandatory evidence: inspect the full product description, title, variant labels and pack-size text, including sold-out pages. A description stating 12 individuals means quantity 12 when it clearly applies to the quoted price. Never default missing quantity to 1, infer quantity from a disabled selector, or assume a sold-out listing is a single animal. Quantity 1 requires explicit single-animal evidence. For every listing supply quantityEvidence as a short verbatim excerpt establishing the exact count, e.g. '12 count', 'Pack of 10', or 'sold individually'. Do not paraphrase or invent this excerpt. If quantity is absent, ambiguous, or cannot be matched to the price, omit the listing and record a research gap. Do not reuse a quantity from a different variant. Use only actual accessible product evidence, original currency, exact quantity, actual observation timestamp. Include public classified fixed-price offers only when verified; for Kijiji include marketplaceSellerId from a stable verified seller profile identifier, never invent one. Exclude shipping, wholesale and mixed cultures. Never invent or substitute evidence. Perform live web research now. Open actual product pages and collect price, quantity, stock status and direct URL. Return every verified listing even if coverage targets are missed. Never return an empty batch as a successful import. Return JSON only, using this structure (repeat species and listings as needed):
{"schemaVersion":1,"species":[{"speciesId":"","commonName":"","scientificName":"","morph":"","listings":[{"vendorName":"","vendorUrl":"","listingUrl":"","listingTitle":"","country":"CA","currency":"CAD","price":0,"priceBasis":"pack","quantity":0,"quantityEvidence":"","available":true,"retail":true,"observedAt":""}],"researchGaps":[]}]}
The zero values are placeholders, never submit them. Supported markets: `+Object.entries(markets).map(([c,v])=>c+" "+v).join(", ")+`. Report missing coverage in researchGaps as strings. Do not calculate averages. Omit unverifiable listings. observedAt means the time you retrieved and inspected the matching evidence in this research session, not the vendor publication, update or crawl date. Use the actual research retrieval time in ISO UTC. Cached product pages are acceptable when price, quantity and availability are explicit; disclose cache limitations. If exact retrieval time is unavailable, use the known research date at 00:00:00Z and disclose this convention. Do not infer stock from search snippets. For classified offers, verify the listing is active and the seller identifier is stable; omit unverifiable offers. Return one fenced JSON code block with no commentary.`;
type Identity={id:string;commonName:string;scientificName:string;morph:string};
export function parseMarketImport(raw:string,records:Identity[],scoped=false){
 if(raw.length>500000)throw new Error("Maximum 500,000 characters");
 const input=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(input?.schemaVersion!==1||!Array.isArray(input.species)||!input.species.length||input.species.length>100)throw new Error("Expected schemaVersion 1 and 1–100 species");
 const norm=(s:unknown)=>typeof s==="string"?s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const url=(v:unknown)=>{if(typeof v!=="string"||v.length>2048)throw new Error("Invalid URL");const u=new URL(v);if(u.protocol!=="https:"||u.username||u.password||u.port)throw new Error("HTTPS URLs required");u.hash="";return u};
 const rows=[];const seen=new Map<string,string>();
 for(const s of input.species){
 if(scoped && (records.length!==1 || input.species.length!==1))throw new Error("Single-record import requires exactly one species");
 const selected=records[0];
 const clean=(v:unknown)=>norm(v).replace(/[“”"‘’\u0027]/g,"").trim();
 const compatible=scoped && (!s.speciesId||s.speciesId===selected.id) && (!s.commonName||clean(s.commonName)===clean(selected.commonName)) && (!s.morph||clean(s.morph)===clean(selected.morph)) && (!s.scientificName||clean(s.scientificName)===clean(selected.scientificName)||clean(s.scientificName)+" "+clean(selected.morph)===clean(selected.scientificName));
 const matches=compatible?[selected]:records.filter(r=>norm(r.commonName)===norm(s.commonName)&&norm(r.scientificName)===norm(s.scientificName)&&norm(r.morph)===norm(s.morph)&&(!s.speciesId||r.id===s.speciesId));
 if(matches.length!==1)throw new Error("Unmatched or ambiguous Index identity: "+String(s.commonName));
 if(!Array.isArray(s.listings))throw new Error("Listings must be an array");
 for(const l of s.listings){
 if(rows.length>=1000)throw new Error("Maximum 1000 listings per import");
 if(typeof l.vendorName!=="string"||!l.vendorName.trim()||l.vendorName.length>150||typeof l.listingTitle!=="string"||!l.listingTitle.trim()||l.listingTitle.length>300||!Object.prototype.hasOwnProperty.call(markets,l.country)||markets[l.country as keyof typeof markets]!==l.currency||typeof l.price!=="number"||!Number.isFinite(l.price)||l.price<0.0001||l.price>=1e10||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>100000||typeof l.available!=="boolean"||l.retail!==true||typeof l.observedAt!=="string")throw new Error("Invalid listing for "+s.commonName);
 const evidence=typeof l.quantityEvidence==="string"?l.quantityEvidence.trim():"";
 if(!evidence||evidence.length>300)throw new Error("Missing or invalid quantity evidence: "+l.listingTitle);
 const counts=[...evidence.matchAll(/\b(\d+)\s*[- ]?\s*(?:count|ct\b|pcs\b|pieces?\b|stück\b|exemplaires?\b|individuals?\b|isopods?\b|springtails?\b|pods?\b|pack\b)|\b(?:pack|culture|group|lot|set|quantity|count|qty|anzahl|stück|lot de)\s*(?:of|de|:)?\s*(\d+)\b/gi)].map(m=>Number(m[1]||m[2]));
 const single=/\b(?:sold individually|single (?:animal|isopod|springtail|pod)|one (?:animal|isopod|springtail|pod)|per individual)\b/i.test(evidence);
 if((counts.length&&counts.some(n=>n!==l.quantity))||(!counts.includes(l.quantity)&&!(l.quantity===1&&single)))throw new Error("Quantity evidence does not clearly support "+l.quantity+": "+l.listingTitle+" — "+evidence);
 if(l.priceBasis!==undefined && !["perPod","pack"].includes(l.priceBasis))throw new Error("Choose pack or perPod for priceBasis");
 const packPrice=l.priceBasis==="perPod" ? Number((l.price*l.quantity).toFixed(4)) : l.price;
 if(packPrice>=1e10)throw new Error("Pack price exceeds the supported range");
 const date=Date.parse(l.observedAt);if(!Number.isFinite(date)||date>Date.now()||date<Date.now()-30*86400000)throw new Error("Observation must be within the past 30 days");
 const vendor=url(l.vendorUrl),listing=url(l.listingUrl);if(listing.pathname==="/"&&!listing.search)throw new Error("Direct product listing URL required");if(l.marketplaceSellerId!==undefined&&(typeof l.marketplaceSellerId!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(l.marketplaceSellerId)))throw new Error("Invalid marketplace seller identifier");const host=(u:URL)=>u.hostname.replace(/^www\./,"");if(host(vendor)!==host(listing))throw new Error("Vendor and listing host must match");
 const key=[matches[0].id,host(vendor),l.country,listing.href,l.quantity,host(vendor)==="kijiji.ca"?l.marketplaceSellerId||"":"",new Date(date).toISOString()].join("|");const signature=JSON.stringify([packPrice,l.available,l.currency]);const previous=seen.get(key);if(previous!==undefined){if(previous!==signature)throw new Error("Conflicting duplicate listing: "+l.listingTitle+" — review price or availability before importing.");continue;}seen.set(key,signature);
 rows.push({species_id:matches[0].id,name:l.vendorName.trim(),vendor_key:host(vendor)==="kijiji.ca"&&typeof l.marketplaceSellerId==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(l.marketplaceSellerId)?host(vendor)+":"+l.marketplaceSellerId:host(vendor),country:l.country,currency:l.currency,feed_url:vendor.origin,listing_url:listing.href,title:l.listingTitle.trim(),price:packPrice,quantity:l.quantity,quantity_evidence:evidence,available:l.available,observed_at:new Date(date).toISOString()});
 }}
 if(!rows.length)throw new Error("No pricing listings found in the pasted JSON. Research actual vendor prices and paste a batch containing at least one listing.");return rows;
}

/** Review each candidate independently; never publish rejected evidence. */
export function reviewMarketImport(raw:string,records:Identity[],scoped=false){
 if(raw.length>500000)throw new Error("Maximum 500,000 characters");
 const input=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
 if(input?.schemaVersion!==1||!Array.isArray(input.species)||!input.species.length||input.species.length>100)throw new Error("Expected schemaVersion 1 and 1–100 species");
 if(scoped&&input.species.length!==1)throw new Error("Select one species");
 const issues:{speciesIndex:number;listingIndex:number;message:string}[]=[];
 let total=0;
 const candidates=new Map<string,{signature:string;si:number;li:number;title:string}[]>();
 const comparable=new Map<string,{price:number;vendor:string;si:number;li:number;title:string}[]>();
 for(const [si,s] of input.species.entries()){
 if(!s||!Array.isArray(s.listings))throw new Error("Listings must be an array");
 for(const [li,l] of s.listings.entries()){
 if(++total>1000)throw new Error("Maximum 1000 listings");
 try{
 const [row]=parseMarketImport(JSON.stringify({schemaVersion:1,species:[{...s,listings:[l]}]}),records,scoped);
 const key=JSON.stringify([row.species_id,row.vendor_key,row.country,row.listing_url,row.quantity,row.observed_at]);
 const comparisonKey=JSON.stringify([row.species_id,row.country,row.quantity]);
 const peers=comparable.get(comparisonKey)||[];peers.push({price:row.price,vendor:row.vendor_key,si,li,title:row.title});comparable.set(comparisonKey,peers);
 const group=candidates.get(key)||[];
 group.push({signature:JSON.stringify([row.price,row.available,row.currency]),si,li,title:row.title});candidates.set(key,group);
 }catch(e){issues.push({speciesIndex:si,listingIndex:li,message:e instanceof Error?e.message:"Invalid evidence"});}
 }}
 for(const group of candidates.values()){
 if(new Set(group.map(row=>row.signature)).size>1)for(const row of group)issues.push({speciesIndex:row.si,listingIndex:row.li,message:"Conflicting duplicate: "+row.title+" — resolve price or availability."});
 }
 for(const peers of comparable.values()){
 const byVendor=new Map<string,number[]>();
 for(const p of peers){const values=byVendor.get(p.vendor)||[];values.push(p.price);byVendor.set(p.vendor,values);}
 const median=(values:number[])=>{const sorted=[...values].sort((a,b)=>a-b);return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;};
 for(const p of peers){const other=[...byVendor.entries()].filter(([vendor])=>vendor!==p.vendor).map(([,values])=>median(values));if(other.length<3)continue;const typical=median(other);if(p.price>typical*5||p.price<typical/5)issues.push({speciesIndex:p.si,listingIndex:p.li,message:"Unusual price: "+p.title+" — more than fivefold from the median of other sellers in this country and pack size. Verify currency, quantity and price before importing."});}
 }
 const rejected=new Set(issues.map(i=>i.speciesIndex+":"+i.listingIndex));
 const acceptedSpecies=input.species.map((s:{listings:unknown[]},si:number)=>({...s,listings:s.listings.filter((_,li)=>!rejected.has(si+":"+li))})).filter((s:{listings:unknown[]})=>s.listings.length);
 const acceptedRaw=JSON.stringify({schemaVersion:1,species:acceptedSpecies});
 return {issues,acceptedRaw,rows:acceptedSpecies.length?parseMarketImport(acceptedRaw,records,scoped):[]};
}
