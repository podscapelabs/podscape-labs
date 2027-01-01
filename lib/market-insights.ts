export const markets={CA:"CAD",US:"USD",PH:"PHP",GB:"GBP",DE:"EUR",FR:"EUR",NL:"EUR",ES:"EUR",IT:"EUR",TH:"THB",JP:"JPY",SG:"SGD",AU:"AUD",MY:"MYR",AT:"EUR",BE:"EUR",IE:"EUR",PT:"EUR",FI:"EUR",GR:"EUR",NZ:"NZD",CH:"CHF",SE:"SEK",NO:"NOK",DK:"DKK",PL:"PLN",CZ:"CZK",HU:"HUF",ID:"IDR",KR:"KRW",TW:"TWD",HK:"HKD",MX:"MXN",BR:"BRL",ZA:"ZAR",IN:"INR"} as const;
export type Observation={vendor:string;listing:string;price:number;quantity:number;observedAt:string;available:boolean;verified:boolean;retail:boolean};
export function summarizeMarket(rows:Observation[],quantity:number,now=Date.now()){
 const unique=new Map<string,Observation>();
 for(const row of rows){const date=Date.parse(row.observedAt);if(!Number.isFinite(date)||date>now||now-date>30*86400000)continue;const key=row.vendor+"|"+row.listing+"|"+row.quantity;const old=unique.get(key);if(!old||date>Date.parse(old.observedAt))unique.set(key,row)}
 const valid=[...unique.values()].filter(r=>r.available&&r.verified&&r.retail&&r.quantity===quantity&&Number.isFinite(r.price)&&r.price>0);
 const vendors=new Map<string,number[]>();for(const row of valid){const prices=vendors.get(row.vendor)||[];prices.push(row.price);vendors.set(row.vendor,prices)}
 const median=(values:number[])=>{const a=[...values].sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null};
 const prices=[...vendors.values()].map(v=>v.reduce((a,b)=>a+b,0)/v.length);
 return {listings:valid.length,vendors:vendors.size,median:median(prices),average:prices.length?prices.reduce((a,b)=>a+b,0)/prices.length:null,min:valid.length?Math.min(...valid.map(r=>r.price)):null,max:valid.length?Math.max(...valid.map(r=>r.price)):null,confidence:valid.length>=10&&vendors.size>=5?"high":valid.length>=5&&vendors.size>=3?"moderate":valid.length?"low":"unavailable"};
}

/** Prices must be converted to a common currency before calling this function. */
export type ValuationObservation = Observation & { priceBasis?: "pack" | "perPod"; country?: string };
export function selectValuationEvidence<T extends ValuationObservation>(rows:T[],country?:string,now=Date.now()) {
  const latest = new Map<string,T>();
  for (const row of rows) {
    const date = Date.parse(row.observedAt);
    if (!Number.isFinite(date) || date > now || !row.vendor.trim() || !row.listing.trim()) continue;
    const key = JSON.stringify([row.vendor.trim().toLowerCase(), row.listing, row.quantity, row.country ?? ""]);
    const old = latest.get(key);
    if (!old || date > Date.parse(old.observedAt)) latest.set(key, row);
  }
  const eligible = [...latest.values()].filter(r => r.available && r.verified && r.retail &&
    Number.isSafeInteger(r.quantity) && r.quantity > 0 && Number.isFinite(r.price) && r.price > 0 &&
    now - Date.parse(r.observedAt) <= 180 * 86400000);
  const local = country ? eligible.filter(r => r.country === country) : [];
  const vendorKey = (r: ValuationObservation) => r.vendor.trim().toLowerCase();
  const useLocal = !!country && new Set(local.map(vendorKey)).size >= 3;
  const selected = useLocal ? local : eligible;
  return {selected,useLocal};
}
export function estimateMarketValue(rows: ValuationObservation[], cultureSize: number, country?: string, now = Date.now()) {
  if (!Number.isSafeInteger(cultureSize) || cultureSize < 1) throw new RangeError("Invalid culture size");
  const {selected,useLocal}=selectValuationEvidence(rows,country,now);
  const vendorKey = (r: ValuationObservation) => r.vendor.trim().toLowerCase();
  const groups = new Map<string, {value:number; weight:number}[]>();
  for (const r of selected) {
    const value = r.priceBasis === "perPod" ? r.price : r.price / r.quantity;
    const age = (now - Date.parse(r.observedAt)) / 86400000;
    const weight = Math.pow(0.5, age / 60) / (1 + Math.abs(Math.log2(r.quantity / cultureSize)));
    const key = vendorKey(r);
    const group = groups.get(key) ?? [];
    group.push({value, weight});
    groups.set(key, group);
  }
  const quantile = (values: {value:number;weight:number}[], q:number): number | null => {
    if (!values.length) return null;
    const sorted = [...values].sort((a,b)=>a.value-b.value);
    const target = sorted.reduce((s,r)=>s+r.weight,0)*q;
    let sum=0;
    for (let i=0;i<sorted.length;i++) {
      sum+=sorted[i].weight;
      if (sum===target && i+1<sorted.length) return (sorted[i].value+sorted[i+1].value)/2;
      if (sum>=target) return sorted[i].value;
    }
    return sorted[sorted.length-1].value;
  };
  // Each independent vendor contributes one estimate, regardless of SKU count.
  const estimates = [...groups.values()].map(g=>({value:quantile(g,0.5)!,weight:1}));
  const perPod = quantile(estimates,0.5);
  const low = quantile(estimates,0.25), high = quantile(estimates,0.75);
  const vendors = groups.size;
  const recentVendors = new Set(selected.filter(r=>now-Date.parse(r.observedAt)<=60*86400000).map(vendorKey)).size;
  return { perPod, total:perPod===null?null:perPod*cultureSize,
    low:low===null?null:low*cultureSize, high:high===null?null:high*cultureSize,
    averagePerPod:vendors?estimates.reduce((s,r)=>s+r.value,0)/vendors:null,
    listings:selected.length, vendors, scope:useLocal?"local":"global",
    confidence:vendors>=5&&recentVendors>=5&&selected.length>=10?"high":vendors>=3&&recentVendors>=2?"moderate":vendors?"low":"unavailable" };
}

/** Never calculate a valuation from an FX-selected subset of the eligible evidence. */
export function convertValuationEvidence<T extends ValuationObservation & {currency:string}>(rows:T[],country:string,currency:string,convert:(price:number,from:string,to:string)=>number|null,now=Date.now()){
 const {selected}=selectValuationEvidence(rows,country,now);
 const converted:ValuationObservation[]=[],missing=new Set<string>();
 for(const row of selected){
  const price=row.currency===currency?row.price:convert(row.price,row.currency,currency);
  if(price===null||!Number.isFinite(price)||price<=0){missing.add(row.currency);continue}
  converted.push({...row,price});
 }
 return {rows:missing.size?[]:converted,missingCurrencies:[...missing].sort(),selected};
}
