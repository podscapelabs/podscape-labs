"use client";
import {useEffect,useState} from "react";
export function ConnectionStatus(){
 const [offline,setOffline]=useState(false);
 useEffect(()=>{const sync=()=>setOffline(!navigator.onLine);sync();window.addEventListener("online",sync);window.addEventListener("offline",sync);return()=>{window.removeEventListener("online",sync);window.removeEventListener("offline",sync)}},[]);
 return offline?<div className="ps-offline-notice" role="status">You’re offline. Changes requiring a connection may not save.</div>:null
}
