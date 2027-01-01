import {recentExchangeRates,type Currency,type ExchangeRates} from "./currency";
let cached:{quote:ExchangeRates;expires:number}|null=null;
let pending:Promise<ExchangeRates|null>|null=null;
export function loadExchangeRates():Promise<ExchangeRates|null>{
 if(cached&&cached.expires>Date.now())return Promise.resolve(cached.quote);
 if(pending)return pending;
 pending=fetch("/api/currency/rates",{signal:AbortSignal.timeout(10000)}).then(async response=>{
  if(!response.ok)return null;
  const quote=await response.json() as ExchangeRates;
  if(quote.base!=="CAD"||!quote.rates)return null;
  const clean=recentExchangeRates(Object.entries(quote.rates).map(([currency,rate])=>({base:"CAD",quote:currency,rate,date:quote.rateDates?.[currency as Currency]??quote.date})));
  if(!clean)return null;
  cached={quote:clean,expires:Date.now()+60000};return clean;
 }).catch(()=>null).finally(()=>{pending=null});
 return pending;
}
