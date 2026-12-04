"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
type Item={slug:string;title:string;variant:string;quantity:number};
const keyFor=(scope:string)=>"podscape-preview-cart-v1:"+scope;
function read(key:string):Item[]{try{const raw=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(raw)?raw.filter(i=>i&&typeof i.slug==="string"&&typeof i.title==="string"&&typeof i.variant==="string"&&Number.isInteger(i.quantity)&&i.quantity>0&&i.quantity<=99).slice(0,100):[]}catch{return []}}
export function AddToPreviewCart({scope,slug,title,variants}:{scope:string;slug:string;title:string;variants:{id:string;title:string}[]}){
 const [selected,setSelected]=useState(variants[0]?.id||""),[notice,setNotice]=useState("");
 const add=()=>{const key=keyFor(scope),items=read(key);const variant=variants.find(v=>v.id===selected)?.title||"";const index=items.findIndex(i=>i.slug===slug&&i.variant===variant);if(index>=0)items[index]={...items[index],quantity:Math.min(99,items[index].quantity+1)};else if(items.length<100)items.push({slug,title,variant,quantity:1});else{setNotice("Cart is full.");return}try{localStorage.setItem(key,JSON.stringify(items));setNotice("Saved to your cart on this device.")}catch{setNotice("Cart could not be saved.")}};
 return <div style={{display:"grid",gap:8}}>{variants.length?<label>Variant<select value={selected} onChange={e=>setSelected(e.target.value)}>{variants.map(v=><option value={v.id} key={v.id}>{v.title}</option>)}</select></label>:null}<button data-ps-action="primary" className="v2-button v2-button-primary" type="button" onClick={add}>Add to preview cart</button><small role="status">{notice||"Planning only — no stock reservation or purchase."}</small><Link href="/shop/cart">View cart →</Link></div>
}
export function PreviewCart({scope}:{scope:string}){
 const key=keyFor(scope);const [items,setItems]=useState<Item[]>([]),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{setItems(read(key));setReady(true);const sync=(e:StorageEvent)=>{if(e.key===key)setItems(read(key))};window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync)},[key]);
 function update(next:Item[]){setItems(next);try{localStorage.setItem(key,JSON.stringify(next));setNotice("")}catch{setNotice("Cart could not be saved.")}}
 return <section className="v2-shop-offline-note"><p>Preview cart · saved on this device. No items are reserved; checkout and payment are not connected.</p>{!ready?<p>Loading cart…</p>:!items.length?<p>Your cart is empty.</p>:items.map((i,index)=><div key={i.slug+":"+i.variant} style={{display:"grid",gap:8,padding:"12px 0",borderBottom:"1px solid var(--border)"}}><Link href={"/shop/"+encodeURIComponent(i.slug)}>{i.title}{i.variant?" · "+i.variant:""}</Link><label>Quantity <input type="number" min="1" max="99" value={i.quantity} onChange={e=>{const qty=Number(e.target.value);if(Number.isInteger(qty)&&qty>=1&&qty<=99)update(items.map((item,j)=>j===index?{...item,quantity:qty}:item))}}/></label><button type="button" onClick={()=>update(items.filter((_,j)=>j!==index))}>Remove</button></div>)}{notice?<p role="status">{notice}</p>:null}<button type="button" disabled>Checkout unavailable</button> <Link href="/shop?view=products">Continue browsing →</Link></section>
}
