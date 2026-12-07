"use client";
import {PreferredPrice} from "@/components/PreferredPrice";
import {useState} from "react";
import {createPortal} from "react-dom";
import Link from "next/link";
import {PortalMedia} from "./PortalMedia";
import {PodscapeInfoDialog} from "./PodscapeInfoDialog";
import {AddToPreviewCart} from "./ShopPreviewCart";
import type {ReactNode} from "react";
export function ProductQuickView({slug,title,summary,price,priceAmount,priceCurrency="CAD",priceFrom=false,availability,image,alt,variants,available,scope,children,className}:{slug:string;title:string;summary:string;price:string;priceAmount?:number;priceCurrency?:"CAD";priceFrom?:boolean;availability:string;image:string|null;alt:string;variants:{id:string;title:string}[];available:boolean;scope:string;children:ReactNode;className:string}){
 const [open,setOpen]=useState(false);
 return <><button className={className} type="button" aria-label={"Quick view "+title} onClick={()=>setOpen(true)} style={{textAlign:"left",font:"inherit",cursor:"pointer",width:"100%"}}>{children}</button>{open?createPortal(<PodscapeInfoDialog eyebrow="Shop · Quick view" title={title} description={summary} icon="shop" onClose={()=>setOpen(false)}><div style={{height:"min(42vh,280px)",borderRadius:10,overflow:"hidden"}}><PortalMedia src={image} alt={alt||title} kind="thumbnail" icon="shop"/></div><p><strong>{priceAmount===undefined?price+" CAD":<PreferredPrice scope={scope} amount={priceAmount} currency={priceCurrency} original={price} from={priceFrom}/>}</strong> · {availability}</p>{available?<AddToPreviewCart scope={scope} slug={slug} title={title} variants={variants}/>:<p>Not available for cart.</p>}<Link href={"/shop/"+encodeURIComponent(slug)} onClick={()=>setOpen(false)}>Full product details →</Link></PodscapeInfoDialog>,document.body):null}</>;
}
