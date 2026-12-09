type MarketBin={speciesId:string;quantity:number;status:string;isArchived:boolean};
export function marketPopulation(bins:MarketBin[]){
 const populations=new Map<string,number>();let total=0;
 for(const b of bins){if(b.isArchived||["planning","no-longer-kept"].includes(b.status)||!Number.isFinite(b.quantity)||b.quantity<=0)continue;total+=b.quantity;if(b.speciesId)populations.set(b.speciesId,(populations.get(b.speciesId)||0)+b.quantity)}
 return {entries:Array.from(populations).sort(([a],[b])=>a.localeCompare(b)),total};
}
