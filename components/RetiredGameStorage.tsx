"use client";
import {useEffect} from "react";
export function RetiredGameStorage(){
 useEffect(()=>{
  try{
   const wallet="podscape:pod-exchange-beta-v1";
   for(const key of Object.keys(localStorage)){
    if(key===wallet || key.startsWith(wallet+":"))localStorage.removeItem(key);
   }
  }catch{/* Storage can be disabled. */}
 },[]);
 return null;
}
