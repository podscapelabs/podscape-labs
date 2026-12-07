import {currencies,isCurrency,type Currency,type ExchangeRates} from "@/lib/currency";
export async function GET(){
 try{
  const response=await fetch("https://api.frankfurter.dev/v2/rates?base=CAD&quotes="+currencies.filter(c=>c!=="CAD").join(","),{next:{revalidate:21600},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error("Rate provider unavailable");
  const rows:unknown=await response.json();
  if(!Array.isArray(rows))throw Error("Invalid rates");
  const rates:Partial<Record<Currency,number>>={CAD:1};
  const dates:string[]=[];
  for(const raw of rows as unknown[]){
   if(!raw||typeof raw!=="object")continue;
   const row=raw as Record<string,unknown>;
   if(!row||row.base!=="CAD"||!isCurrency(row.quote)||typeof row.rate!=="number"||!Number.isFinite(row.rate)||row.rate<=0||typeof row.date!=="string")continue;
   const age=Date.now()-Date.parse(row.date);
   if(!Number.isFinite(age)||age<0||age>7*86400000)continue;
   rates[row.quote]=row.rate;dates.push(row.date);
  }
  if(!dates.length)throw Error("No recent rates");
  const quote:ExchangeRates={base:"CAD",date:dates.sort()[0],rates};
  return Response.json({...quote,source:"Frankfurter"},{headers:{"Cache-Control":"public, s-maxage=3600, max-age=900"}});
 }catch{return Response.json({error:"Exchange rates unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
