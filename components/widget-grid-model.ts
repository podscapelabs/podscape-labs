export type WidgetSize="small"|"medium"|"large";
export type GridPortal="home"|"manager"|"fun-zone"|"shop";
const all=["small","medium","large"] as const;
const wide=["medium","large"] as const;
const large=["large"] as const;
/** Explicit capabilities: complex content remains large until a compact renderer exists. */
export const widgetSizePolicy:Record<GridPortal,Record<string,readonly WidgetSize[]>>={
 home:{hero:large,spotlight:large,recent:large,pins:large,collectionSummary:all,colony:["small","medium"],progress:all,schedule:all,guides:["medium"],games:large,marketNews:large,community:["medium"]},
 manager:{stats:all,care:all,enclosures:large,activity:wide,insights:all},
 "fun-zone":{progress:all,favourites:all,featured:large,categories:large,rankings:large,exchange:large},
 shop:{featured:all,categories:all,recent:all,availability:all,vendors:all}
};
export function supportedSizes(portal:GridPortal,id:string):readonly WidgetSize[]{return portal==="fun-zone"&&id.startsWith("game:")?wide:widgetSizePolicy[portal][id]??large}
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
