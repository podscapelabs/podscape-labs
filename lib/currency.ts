export const currencies=["CAD","USD","GBP","EUR","AUD","PHP","THB","JPY","SGD","MYR","NZD","CHF","SEK","NOK","DKK","PLN","CZK","HUF","IDR","KRW","TWD","HKD","MXN","BRL","ZAR","INR"] as const;
export type Currency=typeof currencies[number];
export function isCurrency(value:unknown):value is Currency{return typeof value==="string"&&(currencies as readonly string[]).includes(value)}
export const currencyStorageKey=(id?:string|null)=>"podscape-currency-v1:"+(id||"guest");
export function readCurrency(id?:string|null):Currency{try{const value=localStorage.getItem(currencyStorageKey(id));return isCurrency(value)?value:"CAD"}catch{return "CAD"}}
export function formatCurrency(amount:number,currency:Currency){return new Intl.NumberFormat("en",{style:"currency",currency,currencyDisplay:"code"}).format(amount)}
export type ExchangeRates={base:Currency;date:string;rates:Partial<Record<Currency,number>>;rateDates?:Partial<Record<Currency,string>>};
export function convertCurrency(amount:number,from:Currency,to:Currency,quote:ExchangeRates):number|null{
 if(!Number.isFinite(amount))return null;
 if(from===to)return amount;
 const a=from===quote.base?1:quote.rates[from],b=to===quote.base?1:quote.rates[to];
 return typeof a==="number"&&typeof b==="number"&&Number.isFinite(a)&&Number.isFinite(b)&&a>0&&b>0?amount/a*b:null;
}

export const fxMaxAgeDays=7;
export const utcDate=(now=Date.now())=>new Date(now).toISOString().slice(0,10);
export function recentExchangeRates(rows:unknown[],now=Date.now()):ExchangeRates|null{
 const today=utcDate(now),cutoff=utcDate(now-fxMaxAgeDays*86400000);
 const rates:Partial<Record<Currency,number>>={CAD:1},rateDates:Partial<Record<Currency,string>>={};
 for(const raw of rows){
  if(!raw||typeof raw!=="object")continue;
  const {base,quote,rate,date}=raw as Record<string,unknown>;
  if(base!=="CAD"||!isCurrency(quote)||quote==="CAD"||typeof rate!=="number"||!Number.isFinite(rate)||rate<=0||typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||utcDate(Date.parse(date))!==date||date<cutoff||date>today)continue;
  if(!rateDates[quote]||date>rateDates[quote]!){rates[quote]=rate;rateDates[quote]=date}
 }
 const dates=Object.values(rateDates).sort();
 return dates.length?{base:"CAD",date:dates[0],rates,rateDates}:null;
}
