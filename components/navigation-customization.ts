import type { PodscapeIconName } from "./PodscapeLineIcon";

export type NavGroup="Main"|"Discover"|"Keeper tools"|"Play & projects"|"Community & studio"|"Coming later"|"Owner";
export type NavChoice={id:string;label:string;href:string;icon:PodscapeIconName;tone:"sage"|"sand"|"rose";group:NavGroup;description:string;planned?:boolean;ownerOnly?:boolean};
export const navigationChoices:NavChoice[]=[
  {id:"owner-tools",label:"Owner Tools",href:"/account/owner-tools",icon:"manager",tone:"sage",group:"Owner",description:"Your private owner management desks",ownerOnly:true},
  {id:"owner-analytics",label:"Analytics",href:"/account/owner-tools/analytics",icon:"community",tone:"sage",group:"Owner",description:"Private platform growth and activity metrics",ownerOnly:true},
  {id:"owner-species",label:"Species Desk",href:"/admin/species",icon:"leaf",tone:"sage",group:"Owner",description:"Edit and publish Index species records",ownerOnly:true},
  {id:"owner-products",label:"Product Desk",href:"/admin/products",icon:"shop",tone:"sand",group:"Owner",description:"Manage products, prices and inventory",ownerOnly:true},
  {id:"owner-guides",label:"Guide Desk",href:"/admin/guides",icon:"book",tone:"sage",group:"Owner",description:"Manage Field Guide content",ownerOnly:true},
  {id:"home",label:"Home",href:"/app",icon:"home",tone:"sage",group:"Main",description:"Your PodScape homepage"},
  {id:"menu",label:"Menu",href:"/menu",icon:"menu",tone:"sand",group:"Main",description:"Explore all PodScape features"},
  {id:"search",label:"Search",href:"/search",icon:"search",tone:"sage",group:"Main",description:"Find species, products, guides and more"},
  {id:"inbox",label:"Inbox",href:"/account/notifications",icon:"note",tone:"sage",group:"Main",description:"Your personal notifications"},
  {id:"account",label:"Account",href:"/account",icon:"community",tone:"sage",group:"Main",description:"Your profile, rewards and account settings"},
  {id:"market",label:"Market Insights",href:"/market",icon:"market",tone:"sand",group:"Discover",description:"Compare real-world species prices by region"},
  {id:"shop",label:"Shop",href:"/shop",icon:"shop",tone:"sand",group:"Discover",description:"Browse the PodScape shop"},
  {id:"ledger",label:"Index",href:"/ledger",icon:"leaf",tone:"sage",group:"Discover",description:"Explore species in the Index"},
  {id:"guides",label:"Guides",href:"/field-guide",icon:"book",tone:"sage",group:"Discover",description:"Husbandry guides and resources"},
  {id:"collection",label:"My Colonies",href:"/keeper/collection",icon:"grid",tone:"sage",group:"Keeper tools",description:"Manage your active enclosures and colony records"},
  {id:"index-collection",label:"Species Collection",href:"/ledger?view=collection",icon:"bookmark",tone:"sage",group:"Discover",description:"Species you have collected in the Index"},
  {id:"wishlist",label:"Wishlist",href:"/ledger?view=wishlist",icon:"heart",tone:"rose",group:"Discover",description:"Species you would like to collect"},
  {id:"quick-care",label:"Quick Care",href:"/keeper/collection?workflow=care",icon:"droplet",tone:"sage",group:"Keeper tools",description:"Choose a bin and record routine maintenance"},
  {id:"multi-care",label:"Multi-care",href:"/keeper/collection?workflow=bulk",icon:"community",tone:"sage",group:"Keeper tools",description:"Record one care action for selected bins"},
  {id:"population",label:"Population",href:"/keeper/collection?workflow=population",icon:"jar",tone:"sage",group:"Keeper tools",description:"Update recorded population and breeding status"},
  {id:"observation",label:"Add observation",href:"/keeper/collection?workflow=notes",icon:"note",tone:"sage",group:"Keeper tools",description:"Record an observation for a chosen bin"},
  {id:"bulk-qr",label:"Bulk QR labels",href:"/keeper/qr?mode=bulk",icon:"qr",tone:"sage",group:"Keeper tools",description:"Generate multiple enclosure labels"},
  {id:"archived-bins",label:"Archived bins",href:"/keeper/collection?view=archived",icon:"bin",tone:"sage",group:"Keeper tools",description:"Browse archived enclosures"},
  {id:"add-bin",label:"Add bin",href:"/keeper/collection?workflow=add",icon:"bin",tone:"sage",group:"Keeper tools",description:"Create a new enclosure"},
  {id:"care-history",label:"Care History",href:"/keeper/collection?workflow=history",icon:"note",tone:"sage",group:"Keeper tools",description:"Review colony care records"},
  {id:"import-bins",label:"Import bins",href:"/keeper/import",icon:"grid",tone:"sage",group:"Keeper tools",description:"Import enclosure records"},
  {id:"picture-puzzles",label:"Picture Puzzles",href:"/fun-zone/picture-puzzles",icon:"grid",tone:"rose",group:"Play & projects",description:"Rebuild artwork and photographs"},
  {id:"pod-exchange",label:"Pod Exchange",href:"/fun-zone/pod-exchange",icon:"gamepad",tone:"rose",group:"Play & projects",description:"Fictional market simulation"},
  {id:"arcade-rankings",label:"Arcade Rankings",href:"/fun-zone/leaderboard",icon:"trophy",tone:"rose",group:"Play & projects",description:"Game leaderboards"},
  {id:"market-rankings",label:"Market Rankings",href:"/fun-zone/pod-exchange/rankings",icon:"trophy",tone:"rose",group:"Play & projects",description:"Fictional market leaderboards"},
  {id:"scan",label:"Scan",href:"/keeper/scan",icon:"scan",tone:"sage",group:"Keeper tools",description:"Scan an enclosure QR code"},
  {id:"qr",label:"QR Creator",href:"/keeper/qr",icon:"qr",tone:"sage",group:"Keeper tools",description:"Create enclosure QR labels"},
  {id:"schedule",label:"Care Schedule",href:"/keeper/collection?workflow=schedule",icon:"calendar",tone:"sage",group:"Keeper tools",description:"View your colony care schedule"},
  {id:"fun-zone",label:"Fun Zone",href:"/fun-zone",icon:"creative",tone:"rose",group:"Play & projects",description:"Puzzles, games and quizzes"},
  {id:"crossword-colony",label:"Crossword Colony",href:"/fun-zone/crossword-colony",icon:"book",tone:"rose",group:"Play & projects",description:"Isopod-themed crossword puzzles"},
  {id:"colony-connections",label:"Colony Connections",href:"/fun-zone/colony-connections",icon:"creative",tone:"rose",group:"Play & projects",description:"Find four hidden groups"},
  {id:"word-burrow",label:"Word Burrow",href:"/fun-zone/word-burrow",icon:"note",tone:"rose",group:"Play & projects",description:"Guess the isopod term"},
  {id:"species-detective",label:"Species Detective",href:"/fun-zone/species-detective",icon:"leaf",tone:"rose",group:"Play & projects",description:"Identify species from clues"},
  {id:"word-search",label:"Word Search",href:"/fun-zone/word-search",icon:"book",tone:"rose",group:"Play & projects",description:"Find hidden hobby terms"},
  {id:"keepers-challenge",label:"Keeper's Challenge",href:"/fun-zone/keepers-challenge",icon:"jar",tone:"rose",group:"Play & projects",description:"Practical colony scenario puzzles"},
  {id:"word-of-the-week",label:"Word of the Week",href:"/fun-zone/word-of-the-week",icon:"note",tone:"rose",group:"Play & projects",description:"Explore isopod vocabulary"},
  {id:"species-quiz",label:"Species Quiz",href:"/fun-zone/species-quiz",icon:"leaf",tone:"rose",group:"Play & projects",description:"Test your isopod knowledge"},
  {id:"podbound",label:"PodBound",href:"/podbound",icon:"podbound",tone:"sand",group:"Play & projects",description:"Original isopod strategy card game"},
  {id:"podbound-cards",label:"Card Catalogue",href:"/podbound/cards",icon:"podbound",tone:"sand",group:"Play & projects",description:"Browse published PodBound game cards"},
  {id:"progress",label:"My Progress",href:"/account/progress",icon:"leaf",tone:"sage",group:"Play & projects",description:"Achievements, levels and EXP"},
  {id:"community",label:"Community",href:"/community",icon:"community",tone:"sage",group:"Community & studio",description:"The PodScape keeper community"},
  {id:"lab",label:"Updates & Improvements",href:"/updates",icon:"news",tone:"rose",group:"Community & studio",description:"Published platform improvements and change notes"},
  {id:"vendor-directory",label:"Vendor Directory",href:"/shop/vendors",icon:"vendor",tone:"sand",group:"Discover",description:"Browse independent hobby breeders and businesses"},
  {id:"creative-network",label:"Creative Network",href:"/community",icon:"creative",tone:"rose",group:"Coming later",description:"Future network for artists and makers",planned:true},
];
export const navigationGroups:NavGroup[]=["Main","Discover","Keeper tools","Play & projects","Community & studio","Coming later","Owner"];
export const initialBottom=["home","shop","scan","collection","menu"];
export const initialHome=["ledger","shop","fun-zone","community","guides","podbound"];
export const choiceById=new Map(navigationChoices.map(item=>[item.id,item]));
/** Portal entrances share the same canonical destinations as shortcuts and navigation. */
export const portalDirectory=[
 {id:"ledger",purpose:"Discover species and care information."},
 {id:"collection",purpose:"Manage your colonies, care and records."},
 {id:"community",purpose:"Connect with the hobby community."},
 {id:"fun-zone",purpose:"Play games and test your knowledge."},
 {id:"market",purpose:"Compare regional species prices."},
 {id:"shop",purpose:"Browse products and supplies."},
 {id:"podbound",purpose:"Explore the original strategy card game."},
 {id:"guides",purpose:"Learn about husbandry and habitats."}
] as const;
export function isPortalChoice(id:string){return portalDirectory.some(portal=>portal.id===id)}
export function availableNavigationChoices(isOwner:boolean){return navigationChoices.filter(item=>isOwner||!item.ownerOnly)}
export type PreferenceArea="bottom"|"home";
export function cleanPreference(value:unknown,area:PreferenceArea,isOwner=false):string[]{
  const defaults=area==="bottom"?initialBottom:initialHome;
  const expected=defaults.length;
  if(!Array.isArray(value))return [...defaults];
  const valid=value.map(id=>id==="manager"?"collection":id).filter((id):id is string=>typeof id==="string"&&choiceById.has(id)&&(isOwner||!choiceById.get(id)?.ownerOnly));
  return [...new Set([...valid,...defaults])].slice(0,expected);
}
export const navigationStorageKey=(area:PreferenceArea,userId?:string|null)=>"podscape-nav-v1-"+area+":"+(userId||"guest");
export function readPreference(area:PreferenceArea,isOwner=false,userId?:string|null):string[]{
  try{return cleanPreference(JSON.parse(localStorage.getItem(navigationStorageKey(area,userId))||(!userId?localStorage.getItem("podscape-nav-v1-"+area):null)||"null"),area,isOwner)}
  catch{return area==="bottom"?[...initialBottom]:[...initialHome]}
}
export function writePreference(area:PreferenceArea,ids:string[],isOwner=false,userId?:string|null){
  const next=cleanPreference(ids,area,isOwner);
  try{localStorage.setItem(navigationStorageKey(area,userId),JSON.stringify(next));window.dispatchEvent(new CustomEvent("podscape-nav-updated",{detail:{area}}))}catch{}
}
export function swapNavigationSlot(ids:string[],index:number,nextId:string){
  const previous=ids.indexOf(nextId);
  const next=[...ids];
  if(previous>=0){next[previous]=ids[index];}
  next[index]=nextId;
  return next;
}
export function moveNavigationSlot(ids:string[],from:number,to:number){
  if(from===to||from<0||to<0||from>=ids.length||to>=ids.length)return ids;
  const next=[...ids];const [item]=next.splice(from,1);next.splice(to,0,item);return next;
}
