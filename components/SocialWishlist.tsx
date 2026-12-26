"use client";
import {useEffect,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import styles from "./SpeciesProfile.module.css";
import {shareWish} from "@/app/ledger/collection/share-wish";
export function SocialWishlist({species,user,wished,shared,names,preview,available}:{species:string;user:string;wished:boolean;shared:boolean;names:string[];preview:boolean;available:boolean}){
 const router=useRouter(),[visible,setVisible]=useState(shared),[pending,start]=useTransition(),[error,setError]=useState("");
 const key="ps-preview-shared-wish:"+user+":"+species;
 useEffect(()=>{try{if(preview&&!wished)localStorage.removeItem(key);setVisible(preview?wished&&localStorage.getItem(key)==="yes":shared)}catch{setVisible(false)}},[key,preview,shared,wished]);
 return <details className={styles.moreDetails}><summary>Also looking for this species</summary>
 <div className={styles.detailContents}>
 {available?(names.length?<ul>{names.map(name=><li key={name}>{name}</li>)}</ul>:<p>No other keepers have shared this wish yet.</p>):<p>Shared keeper names are unavailable.</p>}
 {wished?<><label><input type="checkbox" checked={visible} disabled={pending||(!available&&!preview)} onChange={e=>{const next=e.target.checked;start(async()=>{try{
 if(preview){if(next)localStorage.setItem(key,"yes");else localStorage.removeItem(key)}
 else if(!await shareWish(species,next))throw new Error();
 setVisible(next);setError("");if(!preview)router.refresh();
 }catch{setError("Could not save your sharing preference.")}})}}/> Share my username with keepers looking for this species</label>
 {preview&&<p className={styles.detailDisclaimer}>Preview your choice on this device. Your username stays private.</p>}</>:<p>Add this species to your wishlist to share it.</p>}
 {error&&<p role="alert">{error}</p>}</div></details>;
}
