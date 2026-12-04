"use client";
import Link from "next/link";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetBulletin,WidgetMetric} from "@/components/WidgetGrid";
import {DiscoveryWidget,SubstrateCalculatorWidget} from "@/components/InteractiveWidgets";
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
 {id:"topics",title:"Browse Topics",icon:"grid",render:size=><BrowseCountsWidget title="Browse Topics" icon="grid" choices={choices} size={size} noun="guides"/>},
 {id:"latest",title:"Latest Guides",icon:"note",render:()=> <LatestReadingWidget title="Latest Guides" icon="note" entries={latest.map(g=>({id:g.id,title:g.title,detail:g.category,href:href(g)}))} allHref={allHref} empty="No published guides yet."/>},
 {id:"discover",title:"Discover a Guide",icon:"book",render:size=><DiscoveryWidget title="Discover a Guide" icon="book" size={size} choices={latest.map(g=>({id:g.id,title:g.title,href:href(g),group:g.category,detail:g.summary}))} action="Read"/>},
 {id:"overview",title:"Guide Library",icon:"book",render:size=><WidgetMetric title="Guide Library" icon="book" metrics={[{label:"Published guides",value:guides.length},...(size==="medium"?[{label:"Topics covered",value:choices.filter(c=>c.count>0).length}]:[])]} href={allHref} action="Browse"/>},
 {id:"substrate",title:"Substrate Calculator",icon:"jar",render:size=> <SubstrateCalculatorWidget size={size}/>}
 ];
 return <PortalWidgetWorkspace portal="field-guide" title="Guides" scope={scope} widgets={widgets} defaults={["featured","topics","latest"]}/>;
}
