export const currencies=["CAD","USD","GBP","EUR","AUD","PHP","THB","JPY","SGD","MYR","NZD","CHF","SEK","NOK","DKK","PLN","CZK","HUF","IDR","KRW","TWD","HKD","MXN","BRL","ZAR","INR"] as const;
export type Currency=typeof currencies[number];
export function isCurrency(value:unknown):value is Currency{return typeof value==="string"&&(currencies as readonly string[]).includes(value)}
export const currencyStorageKey=(id?:string|null)=>"podscape-currency-v1:"+(id||"guest");
export function readCurrency(id?:string|null):Currency{try{const value=localStorage.getItem(currencyStorageKey(id));return isCurrency(value)?value:"CAD"}catch{return "CAD"}}
export function formatCurrency(amount:number,currency:Currency){return new Intl.NumberFormat("en",{style:"currency",currency,currencyDisplay:"code"}).format(amount)}
export type ExchangeRates={base:Currency;date:string;rates:Partial<Record<Currency,number>>};
export function convertCurrency(amount:number,from:Currency,to:Currency,quote:ExchangeRates):number|null{
 if(!Number.isFinite(amount))return null;
 if(from===to)return amount;
 const a=from===quote.base?1:quote.rates[from],b=to===quote.base?1:quote.rates[to];
 return typeof a==="number"&&typeof b==="number"&&Number.isFinite(a)&&Number.isFinite(b)&&a>0&&b>0?amount/a*b:null;
}
