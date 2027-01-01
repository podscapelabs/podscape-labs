"use client";
import {useEffect,useState} from "react";
import {InteractiveWidgetPanel} from "./InteractiveWidgets";
import {WidgetMetric,WidgetBulletin} from "./WidgetGrid";
import styles from "./InteractiveWidgets.module.css";
import Link from "next/link";
import {PreferredPrice} from "./PreferredPrice";
import type {ProductRecord} from "@/data/products";
export function saleOffers(products:ProductRecord[],now=Date.now()){return products.flatMap(p=>{if(p.status!=="published"||p.archivedAt||p.availability!=="in-stock"||(p.saleEndsAt&&(!Number.isFinite(Date.parse(p.saleEndsAt))||Date.parse(p.saleEndsAt)<=now)))return [];const variants=p.variants?.length?p.variants.filter(v=>v.isActive&&(!v.inventoryTracked||v.inventoryQuantity>0)):[{id:"base",title:"",priceCents:p.priceCents,compareAtPriceCents:p.compareAtPriceCents}];return variants.filter(v=>v.priceCents>0&&typeof v.compareAtPriceCents==="number"&&v.compareAtPriceCents>v.priceCents).map(v=>({id:p.id+":"+v.id,slug:p.slug,title:p.title,variant:v.title,price:v.priceCents,original:v.compareAtPriceCents!,ends:p.saleEndsAt}))})}
export function OnSaleWidget({products,scope,size}:{products:ProductRecord[];scope:string;size:string}){const [now,setNow]=useState(0);useEffect(()=>{const tick=()=>setNow(Date.now());tick();const timer=window.setInterval(tick,30000);return()=>window.clearInterval(timer)},[]);const offers=now?saleOffers(products,now):[];if(size==="small")return now&&!offers.length?<WidgetBulletin title="On Sale" icon="shop" headline="No active offers" href="/shop?view=sale" action="View offers"/>:<WidgetMetric title="On Sale" icon="shop" metrics={[{label:"Active offers",value:now?offers.length:"…"}]} href="/shop?view=sale" action="View offers"/>;
 const listings=!now?<small>Loading offers…</small>:!offers.length?<small>No active offers.</small>:
 offers.slice(0,size==="medium"?1:size==="all"?offers.length:4).map(o=><div className={styles.offerRow} key={o.id}><Link href={"/shop/"+encodeURIComponent(o.slug)}>{o.title}{o.variant?" · "+o.variant:""}</Link><div><s><PreferredPrice scope={scope} amount={o.original/100} currency="CAD" original={(o.original/100).toFixed(2)}/></s> <strong><PreferredPrice scope={scope} amount={o.price/100} currency="CAD" original={(o.price/100).toFixed(2)}/></strong></div><small>Save {Math.floor((1-o.price/o.original)*100)}%{o.ends?" · Ends "+new Date(o.ends).toLocaleDateString():""}</small></div>);
 if(size==="all")return <div className={styles.offerList}>{listings}</div>;
 return <InteractiveWidgetPanel title="On Sale" icon="shop">
   <div className={styles.body}>{listings}</div>
   <div className={styles.actions}><Link href="/shop?view=sale">View all offers</Link></div>
 </InteractiveWidgetPanel>
}
