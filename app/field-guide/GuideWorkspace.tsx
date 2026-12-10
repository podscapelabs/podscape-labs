"use client";
import Link from "next/link";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetBulletin,WidgetMetric} from "@/components/WidgetGrid";
import {SubstrateCalculatorWidget} from "@/components/InteractiveWidgets";
import {RotatingUpdateWidget} from "@/components/RotatingUpdateWidget";
import {BrowseCountsWidget,LatestReadingWidget} from "@/components/ReadingPortalWidgets";
import {guideCategories} from "@/data/guides";
type Guide={id:string;slug:string;title:string;summary:string;category:string;updatedAt:string};
const allHref="/field-guide?view=all#all-guides";
export function GuideWorkspace({scope,guides}:{scope:string;guides:Guide[]}){
 const latest=[...guides].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
 const featured=guides.find(g=>g.category==="Getting Started")||latest[0];
 const href=(g:Guide)=>"/field-guide/"+g.slug;
 const choices=guideCategories.map(category=>({id:category,label:category,count:guides.filter(g=>g.category===category).length,href:"/field-guide?topic="+encodeURIComponent(category)+"#all-guides"}));
 const widgets:PortalGridWidget[]=[
 {id:"featured",title:"Featured Guide",icon:"book",render:size=><WidgetBulletin title="Featured Guide" icon="book" label={size==="medium"?featured?.category:undefined} headline={featured?.title||"Guides are taking shape"} href={featured?href(featured):allHref} action="Read"/>},
 {id:"latest",title:"Latest Guides",icon:"note",render:()=> <LatestReadingWidget title="Latest Guides" icon="note" entries={latest.map(g=>({id:g.id,title:g.title,detail:g.category,href:href(g)}))} allHref={allHref} empty="No published guides yet."/>},
 {id:"discover",title:"Discover a Guide",icon:"book",render:()=> <RotatingUpdateWidget title="Discover a Guide" icon="book" items={latest.map(g=>({title:g.title,href:href(g),label:g.category,description:g.summary}))} href={allHref} empty="No published guides yet."/>},
 {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <SubstrateCalculatorWidget size={size}/>}
 ];
 return <PortalWidgetWorkspace portal="field-guide" title="Guides" scope={scope} widgets={widgets} defaults={["featured","latest","discover"]}/>;
}
