"use client";
import Link from "next/link";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetBulletin,WidgetMetric} from "@/components/WidgetGrid";
import {DiscoveryWidget} from "@/components/InteractiveWidgets";
import {PublishedArtWidget,BrowseCountsWidget,type ArtEntry} from "@/components/ReadingPortalWidgets";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import tool from "@/components/InteractiveWidgets.module.css";
type Card={id:string;title:string;category:string;set:string;updatedAt:string};
type Species={id:string;title:string;href:string;detail?:string;image?:string|null};
type Product={title:string;href:string;price:string};
const categories=[["species","Species"],["environment","Environments"],["food","Food"],["event","Events"],["gameplay","Gameplay"]];
export function PodBoundWorkspace({scope,cards,artwork,species,product}:{scope:string;cards:Card[]|null;artwork:ArtEntry[];species:Species[];product:Product|null}){
 const latest=cards?.[0];
 const choices=categories.map(([id,label])=>({id,label,count:cards?.filter(c=>c.category===id).length??0,href:"/podbound/cards?category="+id}));
 const widgets:PortalGridWidget[]=[
 {id:"artwork",title:"Card Artwork",icon:"camera",render:size=><PublishedArtWidget entries={artwork} size={size}/>},
 {id:"overview",title:"Card Catalogue",icon:"podbound",render:size=><WidgetMetric title="Card Catalogue" icon="podbound" metrics={[{label:"Published cards",value:cards?.length??"—"},...(size!=="small"?[{label:"Categories represented",value:cards?choices.filter(c=>c.count>0).length:"—"}]:[])]} href="/podbound/cards" action="Browse" note={size==="large"?"Published reveals only, not the total planned card set.":undefined}/>},
 {id:"latest",title:"Latest Card Update",icon:"note",render:size=><WidgetBulletin title="Latest Card Update" icon="note" label={size==="medium"?latest?.set:undefined} headline={latest?.title||(cards?"No published cards yet":"Catalogue unavailable")} href={latest?"/podbound/cards/"+latest.id:"/podbound/cards"} action="View"/>},
 {id:"categories",title:"Card Categories",icon:"grid",render:size=>cards?<BrowseCountsWidget title="Card Categories" icon="grid" choices={choices} size={size} noun="cards"/>:<WidgetMetric title="Card Categories" icon="grid" metrics={[{label:"Catalogue unavailable",value:"—"}]} href="/podbound/cards" action="Browse"/>},
 {id:"species",title:"Real Species",icon:"leaf",render:size=><DiscoveryWidget title="Real Species" icon="leaf" choices={species} size={size} action="Meet"/>},
 {id:"product",title:"PodBound Shop",icon:"shop",render:size=><WidgetBulletin title="PodBound Shop" icon="shop" label={size==="medium"?product?.price:undefined} headline={product?product.title:"The collection is taking shape"} href={product?.href||"/shop?view=products&q=podbound"} action="Browse"/>},
 {id:"game",title:"Meet the Game",icon:"podbound",render:()=> <section className={tool.panel}><header><h2>Small creatures. Big decisions.</h2><PodscapeLineIcon name="podbound"/></header><p>Build your colony, navigate changing environments and discover a tabletop strategy game with real isopod biology at its heart.</p><Link href="/podbound?view=game#the-game">Meet PodBound →</Link><small>Original artwork and published card reveals are available in the card catalogue.</small></section>},
 {id:"studio",title:"From the Studio",icon:"note",render:()=> <WidgetBulletin title="From the Studio" icon="note" headline="Still growing, one card at a time." href="/updates" action="Updates"/>}
 ];
 return <PortalWidgetWorkspace portal="podbound" title="PodBound" scope={scope} widgets={widgets} defaults={["artwork","overview","latest","categories"]}/>;
}
