"use client";
import {useState} from "react";
import Link from "next/link";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock,type PortalShortcut} from "@/components/PortalShortcutDock";
import {PortalWidgetWorkspace,type PortalGridWidget} from "@/components/PortalWidgetWorkspace";
import {WidgetBulletin} from "@/components/WidgetGrid";
import {widgetMatchesSearch} from "@/components/widget-library-search";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import shell from "@/components/PortalShell.module.css";
import tool from "@/components/InteractiveWidgets.module.css";
import styles from "./community.module.css";
const upcoming:{icon:PodscapeIconName;label:string;title:string;copy:string}[]=[
  {icon:"creative",label:"COMING LATER",title:"Creative Network",copy:"Meet the artists, makers and photographers creating around our little world."},
  {icon:"community",label:"IN THE WORKS",title:"Trading Post",copy:"A community space for proposing isopod swaps, with clear agreements and keeper-to-keeper communication."}
];
const explore:{id:string;icon:PodscapeIconName;title:string;copy:string;href:string;cta:string}[]=[
  {id:"keepers",icon:"community",title:"Keepers",copy:"Discover keeper profiles and public wishlists.",href:"/community/keepers",cta:"Browse keepers"},
  {id:"vendors",icon:"vendor",title:"Vendor Directory",copy:"Discover independent breeders and hobby businesses.",href:"/shop/vendors",cta:"Browse vendors"},
  {id:"index",icon:"leaf",title:"Explore the Index",copy:"Discover species and learn about the animals behind the hobby.",href:"/ledger",cta:"Browse species"},
  {id:"guides",icon:"book",title:"Learn something new",copy:"Care, setup and husbandry resources for curious keepers.",href:"/field-guide",cta:"Read guides"},
  {id:"games",icon:"creative",title:"Play together, at your own pace",copy:"Puzzles, quizzes and little challenges in the Fun Zone.",href:"/fun-zone",cta:"Visit Fun Zone"},
  {id:"lab",icon:"note",title:"Follow the studio",copy:"Behind-the-scenes updates and projects taking shape at PodScape Labs.",href:"/updates",cta:"Updates"}
];

const socials:{name:string;copy:string;href:string}[]=[
  {name:"Facebook",copy:"Announcements, species spotlights and community news.",href:"https://www.facebook.com/share/1DpaNVvCJM/"},
  {name:"Instagram",copy:"Isopod photography, creative projects and behind-the-scenes moments.",href:"https://www.instagram.com/podscapelabs/"},
  {name:"TikTok",copy:"Tiny creatures, quick videos and a little PodScape chaos.",href:"https://www.tiktok.com/@podscapelabs"},
  {name:"Discord",copy:"Chat with fellow keepers, share ideas and join the conversation.",href:"https://discord.gg/MRa67kGxz5"}
];


const names:Record<string,string>={vendors:"Vendors",index:"Index",guides:"Guides",games:"Fun Zone",lab:"Updates"};
const destinations=[...explore.map(d=>({...d,group:"Explore"})),...socials.map(d=>({id:d.name.toLowerCase(),title:d.name,icon:"community" as const,copy:d.copy,href:d.href,cta:"Visit "+d.name,group:"Social"}))];
const defaults=["roadmap","facebookGroups"];

export function CommunityPortal({scope,facebookGroups=[]}:{scope:string;facebookGroups?:{name:string;href:string;description:string;category:string;image_url:string}[]}){
 const [query,setQuery]=useState("");
 const term=query.trim();
 const groupMatches=facebookGroups.filter(g=>widgetMatchesSearch(term,g.name,g.description,g.category,"Facebook groups"));
 const matches=destinations.filter(d=>widgetMatchesSearch(term,d.title,d.copy,d.group));
 const features:PortalShortcut[]=destinations.map(d=>({id:d.id,label:names[d.id]||d.title,icon:d.icon,description:d.copy,...(d.group==="Social"?{onClick:()=>window.open(d.href,"_blank","noopener,noreferrer")}:{href:d.href})}));
 const widgets:PortalGridWidget[]=[{id:"facebookGroups",title:"Popular Facebook Groups",icon:"community",group:"Social",render:size=><section className={tool.panel}><header><h2>Popular Facebook Groups</h2><PodscapeLineIcon name="community"/></header><div className={tool.body}>{facebookGroups.length?facebookGroups.slice(0,size==="small"?1:size==="medium"?3:6).map(g=><a key={g.href} href={g.href} target="_blank" rel="noopener noreferrer">{g.image_url?<img src={g.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" style={{width:32,height:32,objectFit:"cover",borderRadius:8,verticalAlign:"middle",marginRight:8}}/>:null}{g.name}{size==="large"?<small>{[g.category,g.description].filter(Boolean).join(" · ")}</small>:null} →</a>):<small>Curated keeper groups coming soon.</small>}</div></section>},{id:"socials",title:"Social Connections",icon:"community",group:"Social",render:()=> <section className={tool.panel}><header><h2>Social Connections</h2><PodscapeLineIcon name="community"/></header><div className={tool.body}>{socials.map(s=><a key={s.name} href={s.href} target="_blank" rel="noreferrer">{s.name} →</a>)}</div></section>},{id:"welcome",title:"Better Together",icon:"community",render:()=> <section className={tool.panel}><header><h2>Better together, little by little.</h2><PodscapeLineIcon name="community"/></header><p>For keepers, creators and curious minds to share discoveries and grow the hobby together.</p><small>PodScape began with a fascination for tiny creatures. Everyone is welcome, from first-time keepers to breeders and artists.</small></section>},{id:"roadmap",title:"Community Roadmap",icon:"note",render:()=> <section className={tool.panel}><header><h2>Community Roadmap</h2><PodscapeLineIcon name="note"/></header>{upcoming.map(item=><div key={item.title}><small>{item.label}</small><strong className={styles.roadmapTitle}>{item.title}</strong><small>{item.copy}</small></div>)}<small>These planned spaces are not open yet.</small></section>}];
 return <main className={styles.portal} id="community-main"><PortalShell title="Community" icon="community" description="Connect, share and grow the hobby together." search={<form className={shell.searchField} role="search" aria-label="Search Community" onSubmit={e=>{e.preventDefault();document.getElementById("community-results")?.focus()}}><PodscapeLineIcon name="search"/><input aria-label="Search Community" type="search" placeholder="Find groups and community spaces…" value={query} onChange={e=>setQuery(e.target.value)} autoComplete="off"/><button type="submit" aria-label="Show matching spaces"><PodscapeLineIcon name="arrow-right"/></button></form>} shortcuts={<PortalShortcutDock portal="community" scope={scope} label="Community shortcuts" defaults={["keepers","vendors","discord","index","guides","games","lab"]} features={features}/>}/>
 {!term&&<Link className={styles.keepersEntry} href="/community/keepers"><PodscapeLineIcon name="community"/><span><strong>Keepers</strong><small>Discover keeper profiles and wishlists</small></span><PodscapeLineIcon name="arrow-right"/></Link>}
 {term?<section id="community-results" tabIndex={-1} className={styles.portalResults} aria-label="Community search results"><header><strong>{matches.length+groupMatches.length} matching results</strong><button data-ps-action="text" type="button" onClick={()=>setQuery("")}>Clear</button></header>{matches.map(d=><Link key={d.id} href={d.href}><PodscapeLineIcon name={d.icon}/><span><strong>{d.title}</strong><small>{d.copy}</small></span><PodscapeLineIcon name="arrow-right"/></Link>)}{groupMatches.map(g=><a key={g.href} href={g.href} target="_blank" rel="noopener noreferrer"><PodscapeLineIcon name="community"/><span><strong>{g.name}</strong><small>{[g.category,g.description].filter(Boolean).join(" · ")||"Facebook group"}</small></span><PodscapeLineIcon name="arrow-right"/></a>)}{!matches.length&&!groupMatches.length?<p>No matching community spaces. Try a different search.</p>:null}</section>:<PortalWidgetWorkspace portal="community" title="Community" scope={scope} defaults={defaults} widgets={widgets.filter(widget=>widget.id==="roadmap"||widget.id==="facebookGroups")} introducedDefaults={["facebookGroups"]} retiredWidgetAliases={{facebook:"roadmap",instagram:"roadmap",tiktok:"roadmap",discord:"roadmap",socials:"roadmap",welcome:"roadmap"}}/>}
 </main>;
}
