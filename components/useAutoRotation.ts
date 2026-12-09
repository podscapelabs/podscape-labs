"use client";
import {useEffect,useRef,useState} from "react";
export const ROTATION_KEY="podscape-auto-rotation";
export const ROTATION_EVENT="podscape-auto-rotation-change";
export function rotationEnabled(){try{return localStorage.getItem(ROTATION_KEY)!=="off"}catch{return true}}
export function useRotationPreference(){const [allowed,setAllowed]=useState(true);useEffect(()=>{const sync=()=>setAllowed(rotationEnabled());sync();window.addEventListener(ROTATION_EVENT,sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener(ROTATION_EVENT,sync);window.removeEventListener("storage",sync)}},[]);return allowed}
/** Shared visibility- and motion-aware carousel timer. Caller owns manual interaction state. */
export function useAutoRotation({enabled,delay,onAdvance,revision,essential=false}:{enabled:boolean;delay:number;onAdvance:()=>void;revision?:number;essential?:boolean}){
 const allowed=useRotationPreference();
 const callback=useRef(onAdvance);callback.current=onAdvance;
 useEffect(()=>{if(!enabled||(!essential&&!allowed))return;const motion=window.matchMedia("(prefers-reduced-motion: reduce)");let timer:number|undefined;
 const stop=()=>{if(timer!==undefined)window.clearInterval(timer);timer=undefined};
 const sync=()=>{stop();if(!document.hidden&&!motion.matches)timer=window.setInterval(()=>callback.current(),delay)};
 sync();document.addEventListener("visibilitychange",sync);motion.addEventListener("change",sync);
 return()=>{stop();document.removeEventListener("visibilitychange",sync);motion.removeEventListener("change",sync)};
 },[enabled,delay,revision,allowed,essential]);
}
