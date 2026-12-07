import type {ExchangeRates} from "./currency";
let cached:{quote:ExchangeRates;expires:number}|null=null;
let pending:Promise<ExchangeRates|null>|null=null;
export function loadExchangeRates():Promise<ExchangeRates|null>{
 if(cached&&cached.expires>Date.now())return Promise.resolve(cached.quote);
 if(pending)return pending;
 pending=fetch("/api/currency/rates",{signal:AbortSignal.timeout(10000)}).then(async response=>{
  if(!response.ok)return null;
  const quote=await response.json() as ExchangeRates;
  if(quote.base!=="CAD"||!quote.rates||!Number.isFinite(Date.parse(quote.date))||Date.now()-Date.parse(quote.date)>7*86400000)return null;
  cached={quote,expires:Date.now()+900000};return quote;
 }).catch(()=>null).finally(()=>{pending=null});
 return pending;
}
