import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {markets,estimateMarketValue,selectValuationEvidence,convertValuationEvidence,type ValuationObservation} from "@/lib/market-insights";
import {convertCurrency,isCurrency,utcDate,type Currency,type ExchangeRates} from "@/lib/currency";
import {GET as getRates} from "@/app/api/currency/rates/route";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const q=new URL(req.url).searchParams,species=q.get("species")||"",country=q.get("country")||"",quantity=Number(q.get("quantity")||10);
 if(!species||species.length>200||!Object.prototype.hasOwnProperty.call(markets,country)||!Number.isSafeInteger(quantity)||quantity<1)return Response.json({error:"Invalid query"},{status:400});
 const db=getSupabaseAdmin();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const currency=markets[country as keyof typeof markets];
 const packs=await db.from("market_price_summary").select("country,currency,quantity,average,median,minimum,maximum,listings,vendors,last_observed,confidence").eq("species_id",species).eq("country",country).order("quantity").limit(50);
 if(packs.error)return Response.json({error:"Unavailable"},{status:503});
 const rows:(ValuationObservation & {currency:Currency})[]=[];
 const now=Date.now();
 for(let offset=0;;offset+=500){
  const page=await db.from("market_observations").select("id,listing_url,price,quantity,observed_at,available,verified,retail,excluded_at,market_sources!inner(canonical_seller_key,vendor_key,country,currency,approved)").eq("species_id",species).eq("market_sources.approved",true).gte("observed_at",new Date(Date.now()-180*86400000).toISOString()).order("id").range(offset,offset+499);
  if(page.error)return Response.json({error:"Unavailable"},{status:503});
  for(const row of page.data||[]){
   const source=(Array.isArray(row.market_sources)?row.market_sources[0]:row.market_sources);
   if(!source||!isCurrency(source.currency)||!isCurrency(currency))continue;
   rows.push({vendor:source.canonical_seller_key||source.vendor_key,listing:row.listing_url,price:Number(row.price),quantity:row.quantity,observedAt:row.observed_at,available:row.available,verified:row.verified&&!row.excluded_at,retail:row.retail,country:source.country,currency:source.currency});
  }
  if((page.data||[]).length<500)break;
 }
 const {selected}=selectValuationEvidence(rows,country,now);
 const foreign=selected.filter(row=>row.currency!==currency);
 let rates:ExchangeRates|null=null;
 if(foreign.length){try{const response=await getRates();if(response.ok)rates=await response.json()}catch{}}
 const converted=convertValuationEvidence(rows,country,currency,(amount,from,to)=>rates&&isCurrency(from)&&isCurrency(to)?convertCurrency(amount,from,to,rates):null,now);
 const missingCurrencies=converted.missingCurrencies.length?[...new Set([...converted.missingCurrencies.filter(c=>!rates?.rates[c as Currency]),...(currency!=="CAD"&&!rates?.rates[currency]?[currency]:[])])].sort():[];
 const fxDates=foreign.flatMap(row=>[row.currency,currency]).filter(c=>c!=="CAD").map(c=>rates?.rateDates?.[c]).filter((d):d is string=>!!d);
 const fxAsOf=fxDates.sort()[0]??null;
 const estimate=estimateMarketValue(converted.rows,quantity,country,now);
 const valuationStatus=converted.missingCurrencies.length?"incomplete_fx":estimate.perPod===null?"no_evidence":"available";
 const unit=estimate.perPod===null?null:{unit_price:estimate.perPod,average_per_pod:estimate.averagePerPod,currency,vendors:estimate.vendors,listings:estimate.listings,scope:estimate.scope,confidence:estimate.confidence,low:estimate.low,high:estimate.high,fxAsOf,fxStale:!!fxAsOf&&fxAsOf<utcDate(now)};
 return Response.json({unit,valuationStatus,missingCurrencies,fxAsOf,prices:(packs.data||[]).map(row=>({...row,confidence:row.vendors<3?"preliminary":row.confidence})),method:"Vendor-balanced median with culture-size and recency weighting; global fallback",minimumVendors:1},{headers:{"Cache-Control":valuationStatus==="incomplete_fx"?"no-store":"public, max-age=300"}});
}
