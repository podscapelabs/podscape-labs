"use client";
import Link from "next/link";
import {useEffect,useState,useTransition} from "react";
import {keeperPreviewKey,parseKeeperPrivacy,type KeeperPrivacy,type SharingKey} from "@/lib/keeper-profile";
import {saveKeeperPrivacy} from "@/app/community/keepers/actions";
import styles from "@/app/community/keepers/keepers.module.css";
const choices:{key:SharingKey;title:string;detail:string}[]=[
 {key:"keeper_profile_public",title:"Discoverable profile",detail:"Let PodScape members find you by username."},
 {key:"wishlist_public",title:"Wishlist",detail:"Species you are looking for."},
 {key:"keeper_collection_public",title:"Species collection",detail:"Species you currently keep, without population counts or bin details."},
 {key:"keeper_progress_public",title:"Keeper level & Molt",detail:"Your level and prestige, not your EXP history."},
 {key:"keeper_mastery_public",title:"Mastery seals",detail:"Completed species mastery seals only."}
];
export function KeeperPrivacySettings({userId,initial,available,preview,usernameValid}:{userId:string;initial:KeeperPrivacy;available:boolean;preview:boolean;usernameValid:boolean}){
 const [value,setValue]=useState(initial),[pending,start]=useTransition(),[status,setStatus]=useState("");
 const key=keeperPreviewKey(userId);
 useEffect(()=>{if(preview)try{const saved=localStorage.getItem(key);if(saved)setValue(parseKeeperPrivacy(JSON.parse(saved)));else if(localStorage.getItem("ps-preview-wishlist-visibility:"+userId)==="public")setValue(v=>({...v,wishlist_public:true}));}catch{}},[key,preview,userId]);
 function change(k:SharingKey,checked:boolean){
  if(k==="keeper_profile_public"&&checked&&!usernameValid)return;
  const next={...value,[k]:checked};setStatus("");
  start(async()=>{try{
   if(preview)localStorage.setItem(key,JSON.stringify(next));
   else if(!available||!await saveKeeperPrivacy(next))throw Error();
   setValue(next);setStatus(preview?"Saved on this device for preview only.":"Privacy preference saved.");
  }catch{setStatus("Could not save your preference. Try again.")}});
 }
 return <section className={styles.privacy}><h2>Keeper profile</h2><p>Everything starts private. Turn off your discoverable profile to hide all shared sections immediately.</p>
 {choices.map(c=><label className={styles.toggleRow} key={c.key}><span><strong>{c.title}</strong><small>{c.detail}</small></span><input type="checkbox" role="switch" checked={value[c.key]} disabled={pending||(!available&&!preview)||(c.key==="keeper_profile_public"&&!usernameValid&&!value.keeper_profile_public)} onChange={e=>change(c.key,e.target.checked)}/></label>)}
 {!usernameValid&&<p>Choose a valid username to make your profile discoverable. <Link href="/account?view=personal">Update username →</Link></p>}
 {!value.keeper_profile_public&&<p>Your profile is private. Section preferences are saved but not visible to other keepers.</p>}
 {preview?<p>Preview only — these controls will not publish real member information.</p>:!available?<p>Sharing is not available yet.</p>:null}
 {status&&<p role="status">{status}</p>}
 <div className={styles.actions}><Link data-ps-action="primary" href="/community/keepers/me">View my profile</Link><Link data-ps-action="secondary" href="/community/keepers">Browse keepers</Link></div>
 </section>;
}
