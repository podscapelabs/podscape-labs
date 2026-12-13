"use client";
import {useEffect,useRef} from "react";
/** Shared visibility- and motion-aware carousel timer. Caller owns manual interaction state. */
export function useAutoRotation({enabled,delay,onAdvance,revision,ignorePreference=false}:{ignorePreference?:boolean;enabled:boolean;delay:number;onAdvance:()=>void;revision?:number}){
 const callback=useRef(onAdvance);callback.current=onAdvance;
 useEffect(()=>{if(!enabled)return;const motion=window.matchMedia("(prefers-reduced-motion: reduce)");let timer:number|undefined;
 const stop=()=>{if(timer!==undefined)window.clearInterval(timer);timer=undefined};
 const sync=()=>{stop();if(!document.hidden&&!motion.matches&&(ignorePreference||rotationEnabled()))timer=window.setInterval(()=>callback.current(),delay)};
 const rotationEnabled=()=>{try{return localStorage.getItem("podscape-auto-rotation")!=="off"}catch{return true}};
 sync();window.addEventListener("podscape-rotation-change",sync);window.addEventListener("storage",sync);document.addEventListener("visibilitychange",sync);motion.addEventListener("change",sync);
 return()=>{stop();window.removeEventListener("podscape-rotation-change",sync);window.removeEventListener("storage",sync);document.removeEventListener("visibilitychange",sync);motion.removeEventListener("change",sync)};
 },[enabled,delay,revision,ignorePreference]);
}
