export type WidgetSize="small"|"medium"|"large";
export type GridPortal="market"|"account"|"achievements"|"analytics"|"home"|"manager"|"fun-zone"|"shop"|"species"|"index"|"owner-studio"|"community"|"field-guide"|"podbound"|"colony"|"colonies";
const all=["small","medium","large"] as const;
const wide=["medium","large"] as const;
const large=["large"] as const;
const compact=["small","medium"] as const;
/** Explicit capabilities: complex content remains large until a compact renderer exists. */
export const widgetSizePolicy:Record<GridPortal,Record<string,readonly WidgetSize[]>>={
 market:{speciesValue:all,marketRange:all,marketCoverage:all},
 account:{level:all,experience:all,member:all,profile:all,security:all,notifications:all,showcase:all,appearance:all},
 achievements:{showcase:all,molt:all,level:all,experience:all,unlocks:all,recent:all,rarity:all,rarest:all,nearby:all,mastery:all},
 analytics:{accounts:all,keeper:all,growth:all,operations:all,online:all,registered:all,confirmed:all,daily:all,weekly:all,monthly:all,isopods:all,springtails:all,population:all,keepers:all,bins:all,species:all,logs:all,recentLogs:all,collections:all,wishlists:all,average:all,profiles:all,testers:all,confirmation:all},
 home:{spotlight:large,recent:all,pins:all,collectionSummary:all,colony:all,progress:all,schedule:all,guides:all,games:all,community:all,todayPlan:all,podbound:all,shopRecent:all,newVendors:all},
 manager:{stats:all,care:all,enclosures:all,activity:all,insights:all,quickBin:wide,substrate:all,watch:wide},
 "fun-zone":{progress:all,favourites:all,featured:all,categories:all,rankings:all,surprise:wide,gameCoverage:all},
 shop:{featured:all,categories:all,recent:all,availability:all,vendors:all,budget:all,sale:all,history:all},
 species:{marketValue:all,care:all,photos:wide,search:large,moisture:all,about:large,traits:all,guides:all,breeding:all,taxonomy:all,nutrition:all,behaviour:all,habitatAdvanced:all,sources:large,personal:large,navigation:large,substrate:all},
 index:{catalogue:all,collection:all,wishlist:all,featured:wide,discover:wide,photoShowcase:wide},
 "owner-studio":{myDesks:all,community:all,activity:all,collection:all,milestone:wide,registrations:wide,themeQA:large,achievementQA:large},
 "field-guide":{featured:compact,latest:large,topics:wide,discover:wide,overview:compact,substrate:all},
 podbound:{simulator:all,overview:all,artwork:wide,latest:compact,categories:wide,species:wide,product:compact,game:large,studio:compact},
 colonies:{myBins:all,marketCoverage:all,marketLeaders:all,marketEvidence:all,marketValue:all,gradient:all,feedingEssentials:all,care:all,activity:all,insights:all,overview:all,population:all,substrate:all,watch:wide},
 colony:{colonyMarketValue:all,speciesTotalValue:all,care:all,population:all,environment:all,observations:all,activity:all,substrate:all,photos:large},
 community:{socials:wide,welcome:large,roadmap:large}
};
export function supportedSizes(portal:GridPortal,id:string):readonly WidgetSize[]{return portal==="fun-zone"&&id.startsWith("game:")?all:portal==="owner-studio"&&id.startsWith("desk:")?compact:widgetSizePolicy[portal][id]??large}
export function defaultWidgetSize(portal:GridPortal,id:string):WidgetSize{
 if((portal==="home"&&id==="spotlight")||(portal==="fun-zone"&&id==="featured"))return "large";
 if(portal==="achievements"&&["showcase","rarity","nearby","mastery"].includes(id))return "large";
 if(portal==="achievements"&&id==="rarest")return "medium";
 if(portal==="account"&&id==="appearance")return "large";
 if(portal==="account"&&id==="showcase")return "medium";
 if(portal==="analytics"&&["accounts","keeper","growth","operations"].includes(id))return "large";
 // Keep existing rich content by default. Compact sizes are deliberate user choices.
 if(portal==="owner-studio"&&id.startsWith("desk:"))return "medium";
 if((portal==="colony"||portal==="community"||portal==="field-guide"||portal==="podbound")&&supportedSizes(portal,id).includes("medium"))return "medium";
 if(id==="substrate"||(portal==="home"&&id==="collectionSummary")||(portal==="colonies"&&id==="overview"))return "large";
 const options=supportedSizes(portal,id);
 return options.includes("small")?"small":options.includes("medium")?"medium":"large";
}
export function normalizeWidgetSizes(portal:GridPortal,value:unknown):Record<string,WidgetSize>{
 if(!value||typeof value!=="object"||Array.isArray(value))return {};
 const result:Record<string,WidgetSize>={};
 for(const [id,size] of Object.entries(value)){
  if(!(Object.prototype.hasOwnProperty.call(widgetSizePolicy[portal],id)||(portal==="fun-zone"&&id.startsWith("game:"))||(portal==="owner-studio"&&id.startsWith("desk:"))))continue;
  if(supportedSizes(portal,id).includes(size as WidgetSize))result[id]=size as WidgetSize;
  else if(size==="large"&&supportedSizes(portal,id).includes("small"))result[id]="small";
 }
 return result;
}
