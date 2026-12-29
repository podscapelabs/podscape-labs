"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {uuid,threadHref} from "./thread";
type Note={id:string;vendor:string;name:string;body:string;createdAt?:string};
export function readPreviewNotes(user:string):Note[]{
 const parsed=JSON.parse(localStorage.getItem("ps-vendor-preview:"+user)||"[]");
 return Array.isArray(parsed)?parsed.filter(n=>n&&uuid.test(n.vendor)&&typeof n.body==="string"&&typeof n.name==="string"&&typeof n.id==="string"):[];
}
export function PreviewMessages({user,vendor,empty=false}:{user:string;vendor?:string;empty?:boolean}){
 const [notes,setNotes]=useState<Note[]>([]);
 useEffect(()=>{const load=()=>{try{setNotes(readPreviewNotes(user))}catch{setNotes([])}};load();window.addEventListener("ps-preview-message",load);return()=>window.removeEventListener("ps-preview-message",load)},[user]);
 return <>{empty&&notes.length===0?<p>No messages yet.</p>:null}{notes.filter(n=>!vendor||n.vendor===vendor).map(n=><article key={n.id}><strong>Preview · You to {n.name}</strong><p>{n.body}</p>{!vendor&&<Link href={threadHref(n.vendor,user)}>Open conversation</Link>}</article>)}</>;
}
