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
