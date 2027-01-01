"use client";
import Link from "next/link";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetBulletin,WidgetMetric} from "@/components/WidgetGrid";
import {DiscoveryWidget,InteractiveWidgetPanel} from "@/components/InteractiveWidgets";
import {PublishedArtWidget,BrowseCountsWidget,type ArtEntry} from "@/components/ReadingPortalWidgets";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import tool from "@/components/InteractiveWidgets.module.css";
type Card={id:string;title:string;category:string;set:string;updatedAt:string};
type Species={id:string;title:string;href:string;detail?:string;image?:string|null};
type Product={title:string;href:string;price:string};
const categories=[["species","Species"],["environment","Environments"],["food","Food"],["event","Events"],["gameplay","Gameplay"]];
export function PodBoundWorkspace({scope,cards,artwork,species,product,canPlay=false}:{canPlay?:boolean;scope:string;cards:Card[]|null;artwork:ArtEntry[];species:Species[];product:Product|null}){
 const latest=cards?.[0];
 const choices=categories.map(([id,label])=>({id,label,count:cards?.filter(c=>c.category===id).length??0,href:"/podbound/cards?category="+id}));
 const widgets:PortalGridWidget[]=[
 ...(canPlay?[{id:"simulator",title:"Play Simulator",icon:"gamepad" as const,render:(size:import("@/components/WidgetGrid").WidgetSize)=><WidgetBulletin title="Play Simulator" icon="gamepad" headline="Enter the arena" label={size==="small"?undefined:"Owner playtest"} description={size==="large"?"Play PodBound directly inside PodScape.":undefined} href="/podbound/play" action="Play"/>}]:[]),
 {id:"artwork",title:"Card Artwork",icon:"camera",render:size=><PublishedArtWidget entries={artwork} size={size}/>},
 {id:"latest",title:"Latest Card Update",icon:"note",render:size=>latest?<WidgetBulletin title="Latest Card Update" icon="note" label={size==="medium"?latest?.set:undefined} headline={latest?.title||(cards?"No published cards yet":"Catalogue unavailable")} href={latest?"/podbound/cards/"+latest.id:"/podbound/cards"} action="View"/>:<InteractiveWidgetPanel title="Latest Card Update" icon="note"><div className={tool.body}><small>{cards?"No published cards yet.":"Card catalogue unavailable."}</small></div></InteractiveWidgetPanel>},
 {id:"species",title:"Real Species",icon:"leaf",render:size=><DiscoveryWidget title="Real Species" icon="leaf" choices={species} size={size} action="Meet" empty="No species linked to published cards yet."/>},
 {id:"product",title:"PodBound Shop",icon:"shop",render:size=><WidgetBulletin title="PodBound Shop" icon="shop" label={size==="medium"?product?.price:undefined} headline={product?product.title:"The collection is taking shape"} href={product?.href||"/shop?view=products&q=podbound"} action="Browse"/>},
 {id:"studio",title:"From the Studio",icon:"note",render:()=> <WidgetBulletin title="From the Studio" icon="note" headline="Still growing, one card at a time." href="/updates" action="Updates"/>}
 ];
 return <PortalWidgetWorkspace portal="podbound" title="PodBound" scope={scope} widgets={widgets} defaults={["artwork","latest","species"]}/>;
}
