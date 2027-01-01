"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {keeperPreviewKey,parseKeeperPrivacy,keeperVisitorPreview,type KeeperPrivacy,type KeeperProfile,type KeeperSpecies} from "@/lib/keeper-profile";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import styles from "./keepers.module.css";
type Tab="wishlist"|"collection"|"mastery";
const definitions:{key:Tab;label:string;empty:string}[]=[{key:"wishlist",label:"Wishlist",empty:"No species on this wishlist yet."},{key:"collection",label:"Collection",empty:"No species in this collection yet."},{key:"mastery",label:"Mastery",empty:"No completed mastery seals yet."}];
export function KeeperProfileView({profile,own,preview,demo,privacy,userId,usernameValid=true,privacyAvailable=true,unavailable=false}:{profile:KeeperProfile;own:boolean;preview:boolean;demo:boolean;privacy?:KeeperPrivacy;userId?:string;usernameValid?:boolean;privacyAvailable?:boolean;unavailable?:boolean}){
 const [prefs,setPrefs]=useState(privacy),[tab,setTab]=useState<Tab>("wishlist"),[filter,setFilter]=useState(""),[limit,setLimit]=useState(12),[status,setStatus]=useState(""),[visitor,setVisitor]=useState(false);
 useEffect(()=>{if(own&&preview&&userId)try{const saved=localStorage.getItem(keeperPreviewKey(userId));if(saved)setPrefs(parseKeeperPrivacy(JSON.parse(saved)));else if(localStorage.getItem("ps-preview-wishlist-visibility:"+userId)==="public")setPrefs(p=>parseKeeperPrivacy({...p,wishlist_public:true}));}catch{}},[own,preview,userId]);
 const shareable=usernameValid&&(preview||privacyAvailable);
 const data:KeeperProfile=own&&visitor?keeperVisitorPreview(profile,prefs,shareable):profile;
 const tabs=definitions.filter(d=>data[d.key]!==null), selected=tabs.find(d=>d.key===tab)||tabs[0];
 const records=selected?(data[selected.key]||[]).filter(s=>s.name.toLowerCase().includes(filter.toLowerCase())):[];
 return <main className={styles.page}><Link className={styles.back} href="/community/keepers">← Keepers</Link>
 {demo&&<p className={styles.notice}>Sample profile · fictional keeper and example collection.</p>}
 {own&&<p className={styles.notice}>{!shareable?"Your profile is private.":preview?"Private preview · no information is being published.":prefs?.keeper_profile_public?"Visible to PodScape members.":"Your profile is private. Only you can see this preview."}</p>}
 <header className={styles.profileHero}><span className={styles.largeAvatar} aria-hidden="true">{profile.username.slice(0,2).toUpperCase()}</span><div><h1>{usernameValid?"@"+profile.username:"Your keeper profile"}</h1>{data.progress&&<div className={styles.level}><span>Level {data.progress.level}</span><span>Molt {data.progress.molt}</span></div>}</div>{own&&<Link className={styles.edit} href="/account?view=privacy" aria-label="Edit profile privacy"><PodscapeLineIcon name="edit"/></Link>}</header>
 {own&&!usernameValid&&<p className={styles.notice}>Choose a valid username before sharing your profile. <Link href="/account?view=personal">Update username →</Link></p>}
 {own&&<div className={styles.actions}><button type="button" data-ps-action="secondary" aria-pressed={visitor} onClick={()=>{setVisitor(v=>!v);setTab("wishlist");setFilter("");setLimit(12)}}>{visitor?"View my private profile":"Preview as visitor"}</button><Link data-ps-action="primary" href="/account?view=privacy">Manage sharing</Link>{!preview&&shareable&&prefs?.keeper_profile_public&&<button data-ps-action="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+"/community/keepers/"+encodeURIComponent(profile.username));setStatus("Profile link copied.")}catch{setStatus("Copy unavailable. Use the open profile link.")}}}>Copy profile link</button>}{!preview&&shareable&&prefs?.keeper_profile_public&&<Link data-ps-action="secondary" href={"/community/keepers/"+encodeURIComponent(profile.username)}>Open shared profile</Link>}</div>}
 {own&&<p className={styles.notice}>{visitor?(!shareable||!prefs?.keeper_profile_public?"Not discoverable by other keepers.":"Visitor preview: only opted-in sections are visible."):"Private owner view · includes your own collection, wishlist and progress."}</p>}{status&&<p role="status">{status}</p>}
 {unavailable&&<p className={styles.notice}>Some profile information is temporarily unavailable.</p>}
 {tabs.length>0?<><div className={styles.stats}>{tabs.map(t=><button key={t.key} type="button" aria-pressed={selected?.key===t.key} onClick={()=>{setTab(t.key);setLimit(12);setFilter("")}}><strong>{data[t.key]?.length??0}</strong><small>{t.label}</small></button>)}</div>
 <section className={styles.profileSection}><div className={styles.sectionHeading}><h2>{selected?.label}</h2>{(data[selected!.key]?.length??0)>12||filter?<input type="search" aria-label={"Search "+selected?.label} value={filter} onChange={e=>{setFilter(e.target.value);setLimit(12)}} placeholder="Find species…"/>:null}</div>
 <div className={styles.speciesGrid}>{records.slice(0,limit).map(s=><SpeciesTile key={s.id} species={s} golden={selected?.key==="mastery"}/>)}</div>
 {!records.length&&<p className={styles.notice}>{filter?"No matching species.":selected?.empty}</p>}
 {records.length>limit&&<button data-ps-action="secondary" type="button" onClick={()=>setLimit(l=>l+12)}>Show more ({records.length-limit})</button>}</section></>:<p className={styles.notice}>{own?"No sections are visible in this view. Manage sharing to change your visitor preview.":"This keeper hasn't shared any species sections."}</p>}
 </main>;
}
function SpeciesTile({species:s,golden}:{species:KeeperSpecies;golden:boolean}){
 return <Link className={styles.speciesTile} href={"/ledger/"+s.slug}><span className={golden?styles.goldSeal:styles.speciesPhoto}>{s.image?<img src={s.image} alt="" loading="lazy" style={{objectPosition:s.positionX+"% "+s.positionY+"%",transform:"scale("+s.zoom+")"}}/>:<PodscapeLineIcon name="leaf"/>}</span><strong>{s.name}</strong></Link>;
}
