"use client";

import {useState,useActionState} from "react";
import Link from "next/link";
import {requestEarlyAccess} from "@/app/account/early-access";
import {CustomerAccountForm} from "./CustomerAccountForm";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "./MaintenanceMemberAccess.module.css";

export function MaintenanceMemberAccess({approved=false}:{approved?:boolean}){
 const [requestOpen,setRequestOpen]=useState(false);
 const [requestState,requestSubmit,requestPending]=useActionState(requestEarlyAccess,{error:"",message:""});
 const [mode,setMode]=useState<"login"|"sign-up">("login");
 return <section className={styles.section} id="member-access" aria-labelledby="member-access-title">
  <div className={styles.heading}><div><h2 id="member-access-title">Member access</h2></div></div>
  {approved?<div className={styles.signedIn}>
    <div><strong>Your access is ready.</strong><p>You are signed in with an approved PodScape account.</p></div>
    <Link href="/app">Open my PodScape <PodscapeLineIcon name="arrow-right"/></Link>
   </div>:
   <>
    <div className={styles.tabs} role="group" aria-label="Choose beta account access">
     <button type="button" className={mode==="login"?styles.selected:undefined} aria-pressed={mode==="login"} onClick={()=>setMode("login")}>Sign in</button>
     <button type="button" className={mode==="sign-up"?styles.selected:undefined} aria-pressed={mode==="sign-up"} onClick={()=>setMode("sign-up")}>Create account</button>
    </div>
    <div className={styles.form}>
     <CustomerAccountForm key={mode} kind={mode} embedded/>
    </div>
    <p className={styles.accessNote}><PodscapeLineIcon name="check"/> Approved emails only · Verification required</p>
    <button type="button" aria-expanded={requestOpen} onClick={()=>setRequestOpen(v=>!v)} style={{border:"1px solid var(--border)",borderRadius:10,padding:12,background:"var(--surface-secondary)",color:"var(--accent)",fontWeight:700,cursor:"pointer"}}>{requestOpen?"Close request form":"Request Early Access"}</button>
    {requestOpen?<div className={styles.form}><form action={requestSubmit}>
     <label htmlFor="early-name">Name</label><input id="early-name" name="name" autoComplete="name" maxLength={100} required/>
     <label htmlFor="early-email">Email</label><input id="early-email" name="email" type="email" autoComplete="email" maxLength={254} required/>
     <label htmlFor="early-message">Message (optional)</label><textarea id="early-message" name="message" maxLength={1000} rows={3} style={{background:"var(--surface-secondary)",color:"var(--text-primary)",border:"1px solid var(--border)",borderRadius:10,padding:10}}/>
     <div hidden><input name="website" tabIndex={-1} autoComplete="off"/></div>
     {requestState.error?<p role="alert">{requestState.error}</p>:null}
     {requestState.message?<p role="status">{requestState.message}</p>:null}
     <button type="submit" disabled={requestPending||!!requestState.message}>{requestPending?"Sending…":"Send request"}</button>
    </form></div>:null}
   </>
  }
 </section>;
}
