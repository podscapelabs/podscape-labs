"use client";
import {useLayoutEffect} from "react";
import {usePathname} from "next/navigation";
import {applyThemePreference,storedThemePreference} from "@/lib/theme-runtime";
import {resolveTheme,THEME_STORAGE_KEY} from "@/lib/theme-registry";

/** Keep the document palette independent of route rendering and record changes. */
export function ThemePersistence(){
 const pathname=usePathname();
 useLayoutEffect(()=>{
  const root=document.documentElement;
  const media=window.matchMedia("(prefers-color-scheme: dark)");
  const restore=()=>{
   try{
    const preference=storedThemePreference();
    if(root.dataset.themePreference!==preference||root.dataset.theme!==resolveTheme(preference,media.matches))applyThemePreference(preference);
   }catch{}
  };
  restore();
  const observer=new MutationObserver(restore);
  observer.observe(root,{attributes:true,attributeFilter:["data-theme","data-theme-preference"]});
  const storage=(event:StorageEvent)=>{if(event.key===THEME_STORAGE_KEY||event.key===null)restore()};
  media.addEventListener("change",restore);
  window.addEventListener("storage",storage);
  window.addEventListener("pageshow",restore);
  return ()=>{observer.disconnect();media.removeEventListener("change",restore);window.removeEventListener("storage",storage);window.removeEventListener("pageshow",restore)};
 },[pathname]);
 return null;
}
