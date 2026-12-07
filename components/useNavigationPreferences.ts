"use client";
import {useLayoutEffect,useState} from "react";
import {cleanPreference,initialBottom,initialHome,readPreference,writePreference,type PreferenceArea} from "./navigation-customization";
import {recordExperienceAction} from "./experience-achievements";

export function useNavigationPreferences(area:PreferenceArea,isOwner=false,userId?:string|null){
  const [ids,setIds]=useState<string[]>(area==="bottom"?[...initialBottom]:[...initialHome]);
  const scope=area+":"+String(isOwner)+":"+(userId||"guest");
  const [loadedScope,setLoadedScope]=useState<string|null>(null);
  useLayoutEffect(()=>{
    const refresh=()=>setIds(readPreference(area,isOwner,userId));
    refresh();setLoadedScope(scope);
    const update=(event:Event)=>{const detail=(event as CustomEvent<{area:string}>).detail;if(!detail||detail.area===area)refresh()};
    window.addEventListener("storage",refresh);
    window.addEventListener("podscape-nav-updated",update);
    return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("podscape-nav-updated",update)}
  },[area,isOwner,userId,scope]);
  const change=(values:string[])=>{const clean=cleanPreference(values,area,isOwner);setIds(clean);writePreference(area,clean,isOwner,userId);const defaults=area==="bottom"?initialBottom:initialHome;if(clean.join("|")!==ids.join("|")&&clean.join("|")!==defaults.join("|"))void recordExperienceAction("nav_personalized",{area,ids:clean});};
  const reset=()=>change(area==="bottom"?initialBottom:initialHome);
  return {ids,change,reset,ready:loadedScope===scope};
}
