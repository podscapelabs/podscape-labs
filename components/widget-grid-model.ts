export type WidgetSize="small"|"medium"|"large";
export type GridPortal="home"|"manager"|"fun-zone"|"shop"|"species"|"index"|"owner-studio";
const all=["small","medium","large"] as const;
const wide=["medium","large"] as const;
const large=["large"] as const;
/** Explicit capabilities: complex content remains large until a compact renderer exists. */
export const widgetSizePolicy:Record<GridPortal,Record<string,readonly WidgetSize[]>>={
 home:{hero:large,spotlight:large,recent:all,pins:all,collectionSummary:all,colony:all,progress:all,schedule:all,guides:wide,games:all,marketNews:all,community:wide},
 manager:{stats:all,care:all,enclosures:all,activity:all,insights:all},
 "fun-zone":{progress:all,favourites:all,featured:large,categories:all,rankings:all,exchange:all},
 shop:{featured:all,categories:all,recent:all,availability:all,vendors:all},
 species:{care:all,collection:all,photos:large,search:large,moisture:all,about:large,traits:all,guides:all,breeding:all,taxonomy:all,nutrition:all,behaviour:all,habitatAdvanced:all,sources:large,personal:large,navigation:large},
 index:{catalogue:all,collection:all,wishlist:all,featured:wide},
 "owner-studio":{community:all,activity:all,collection:all}
};
export function supportedSizes(portal:GridPortal,id:string):readonly WidgetSize[]{return portal==="fun-zone"&&id.startsWith("game:")?all:widgetSizePolicy[portal][id]??large}
export function defaultWidgetSize(portal:GridPortal,id:string):WidgetSize{
 // Keep existing rich content by default. Compact sizes are deliberate user choices.
 return portal==="home"&&["colony","progress","guides","community"].includes(id)?"medium":portal==="fun-zone"&&(id==="progress"||id.startsWith("game:"))?"medium":"large";
}
export function normalizeWidgetSizes(portal:GridPortal,value:unknown):Record<string,WidgetSize>{
 if(!value||typeof value!=="object"||Array.isArray(value))return {};
 const result:Record<string,WidgetSize>={};
 for(const [id,size] of Object.entries(value)){
  if((Object.prototype.hasOwnProperty.call(widgetSizePolicy[portal],id)||(portal==="fun-zone"&&id.startsWith("game:")))&&supportedSizes(portal,id).includes(size as WidgetSize))result[id]=size as WidgetSize;
 }
 return result;
}
