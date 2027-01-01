export type Unit={currency:string;unit_price:number|string;vendors:number;listings:number;scope?:string;confidence?:string;low?:number;high?:number;fxAsOf?:string|null;fxStale?:boolean};
export class MarketFxUnavailableError extends Error {}
const cache=new Map<string,{expires:number;unit:Unit|null}>();
const pending=new Map<string,Promise<Unit|null>>();
const ttl=300000;
export function loadMarketUnit(country:string,id:string,quantity=10):Promise<Unit|null>{
 const key=JSON.stringify([country,id,quantity]);const saved=cache.get(key);if(saved&&saved.expires>Date.now())return Promise.resolve(saved.unit);
 const existing=pending.get(key);if(existing)return existing;
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
 const request=(async()=>{try{const response=await fetch("/api/market/summary?country="+encodeURIComponent(country)+"&species="+encodeURIComponent(id)+"&quantity="+encodeURIComponent(String(quantity)),{signal:controller.signal});if(!response.ok)throw new Error("Market pricing unavailable");const data=await response.json();if(data.valuationStatus==="incomplete_fx")throw new MarketFxUnavailableError("Exchange rates incomplete");const unit:Unit|null=data.unit??null;if(cache.size>=500){const oldest=cache.keys().next().value;if(oldest!==undefined)cache.delete(oldest)}cache.set(key,{expires:Date.now()+ttl,unit});return unit}finally{clearTimeout(timer);pending.delete(key)}})();
 pending.set(key,request);return request;
}
