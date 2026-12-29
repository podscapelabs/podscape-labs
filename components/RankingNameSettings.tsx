"use client";
import {useEffect,useState} from "react";

function RankingNameSetting({label,endpoint}:{label:string;endpoint:string}){
 const [hidden,setHidden]=useState<boolean|null>(null);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  async function read(){
   try{
    const response=await fetch(endpoint,{cache:"no-store",signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!data.signedIn || typeof data.hideUsername!=="boolean")throw Error();
    setHidden(data.hideUsername);
   }catch{if(!controller.signal.aborted)setError("Could not load your preference.");}
  }
  void read();
  return ()=>controller.abort();
 },[endpoint,retry]);
 async function save(value:boolean){
  setSaving(true);setError("");
  try{
   const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({hideUsername:value})});
   if(!response.ok)throw Error();
   setHidden(value);
  }catch{setError("Could not save this preference. Try again.");}
  finally{setSaving(false);}
 }
 return <div><label>{label} <select disabled={hidden===null||saving} value={hidden===null?"":hidden?"anonymous":"public"} onChange={e=>void save(e.target.value==="anonymous")}>
 {hidden===null&&<option value="">Loading…</option>}<option value="anonymous">Anonymous Keeper</option><option value="public">Public username</option></select></label>
 {error&&<p role="alert">{error} {hidden===null&&<button type="button" onClick={()=>{setError("");setRetry(n=>n+1)}}>Retry</button>}</p>}</div>;
}
export function RankingNameSettings(){
 return <section><h2>Ranking privacy</h2><p>Choose the name shown beside your score on each leaderboard.</p>
 <RankingNameSetting label="Lifetime EXP" endpoint="/api/progress/rankings"/>
 <RankingNameSetting label="Arcade" endpoint="/api/fun-zone/rankings"/></section>;
}
