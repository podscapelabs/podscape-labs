"use client";
import {useEffect,useState,useTransition} from "react";
import Link from "next/link";
import {setWishlistVisibility} from "@/app/account/wishlist/actions";
export function WishlistVisibilitySettings({userId,initial,available,preview}:{userId:string;initial:boolean;available:boolean;preview:boolean}){
 const [visible,setVisible]=useState(initial),[pending,start]=useTransition(),[status,setStatus]=useState("");
 const key="ps-preview-wishlist-visibility:"+userId;
 useEffect(()=>{if(preview&&!available)try{setVisible(localStorage.getItem(key)==="public")}catch{}},[key,preview,available]);
 function change(value:boolean){setStatus("");start(async()=>{try{
  if(available){if(!await setWishlistVisibility(value))throw Error()}
  else if(preview){localStorage.setItem(key,value?"public":"private")}
  else throw Error();
  setVisible(value);setStatus(available?"Wishlist preference saved.":"Preview saved on this device only.");
 }catch{setStatus("Could not save your wishlist preference.")}})}
 return <section><h2>Wishlist privacy</h2><p>Choose who can see the species on your wishlist. Private by default. Public shares your username and wishlist with PodScape members, not your colonies or private details.</p>
 <label>Wishlist visibility <select aria-label="Wishlist visibility" value={visible?"public":"private"} disabled={pending||(!available&&!preview)} onChange={e=>change(e.target.value==="public")}><option value="private">Private · only me</option><option value="public">Public · PodScape members</option></select></label>
 {visible&&available?<p><Link href={"/account/wishlist/"+userId}>Open my shareable wishlist →</Link><br/><button type="button" data-ps-action="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+"/account/wishlist/"+userId);setStatus("Link copied.")}catch{setStatus("Open the wishlist to copy its link.")}}}>Copy wishlist link</button></p>:null}
 {!available&&preview?<p>Preview only — no wishlist is made public until the database update is approved. {visible&&<Link href={"/account/wishlist/"+userId}>Preview my shared wishlist →</Link>}</p>:!available?<p>Wishlist sharing is temporarily unavailable.</p>:null}
 {status&&<p role="status">{status}</p>}</section>;
}
