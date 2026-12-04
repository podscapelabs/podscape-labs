"use client";
import {useEffect,useRef} from "react";
/** Shared visibility- and motion-aware carousel timer. Caller owns manual interaction state. */
export function useAutoRotation({enabled,delay,onAdvance,revision}:{enabled:boolean;delay:number;onAdvance:()=>void;revision?:number}){
 const callback=useRef(onAdvance);callback.current=onAdvance;
 useEffect(()=>{if(!enabled)return;const motion=window.matchMedia("(prefers-reduced-motion: reduce)");let timer:number|undefined;
 const stop=()=>{if(timer!==undefined)window.clearInterval(timer);timer=undefined};
 const sync=()=>{stop();if(!document.hidden&&!motion.matches)timer=window.setInterval(()=>callback.current(),delay)};
 sync();document.addEventListener("visibilitychange",sync);motion.addEventListener("change",sync);
 return()=>{stop();document.removeEventListener("visibilitychange",sync);motion.removeEventListener("change",sync)};
 },[enabled,delay,revision]);
}
