import {currencies,fxMaxAgeDays,recentExchangeRates,utcDate,type ExchangeRates} from "@/lib/currency";
const endpoint="https://api.frankfurter.dev/v2/rates?base=CAD&quotes="+currencies.filter(c=>c!=="CAD").join(",");
let last:ExchangeRates|null=null,expires=0,pending:Promise<ExchangeRates|null>|null=null;

async function providerRows(url:string):Promise<unknown[]>{
 try{
  const response=await fetch(url,{next:{revalidate:3600},signal:AbortSignal.timeout(8000)});
  if(!response.ok)return [];
  const data:unknown=await response.json();
  return Array.isArray(data)?data:[];
 }catch{return []}
}
function snapshotRows(quote:ExchangeRates|null):unknown[]{
 return Object.entries(quote?.rates??{}).map(([currency,rate])=>({base:"CAD",quote:currency,rate,date:quote?.rateDates?.[currency as keyof typeof quote.rateDates]}));
}
async function getQuote(){
 const now=Date.now();
 if(last&&expires>now)return last;
 if(pending)return pending;
 pending=(async()=>{
  // A holiday's latest response may include only a handful of currencies.
  // Recover each currency separately from recent official historical observations.
  const [latest,history]=await Promise.all([
   providerRows(endpoint),
   providerRows(endpoint+"&from="+utcDate(now-fxMaxAgeDays*86400000)+"&to="+utcDate(now))
  ]);
  last=recentExchangeRates([...latest,...history,...snapshotRows(last)],now);
  expires=now+(last&&Object.keys(last.rates).length===currencies.length?900000:60000);
  return last;
 })().finally(()=>{pending=null});
 return pending;
}
export async function GET(){
 const quote=await getQuote();
 if(!quote)return Response.json({error:"Exchange rates unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
 const missingCurrencies=currencies.filter(c=>quote.rates[c]===undefined);
 return Response.json({...quote,source:"Frankfurter",missingCurrencies},{headers:{"Cache-Control":missingCurrencies.length?"public, s-maxage=60, max-age=30":"public, s-maxage=900, max-age=300"}});
}
