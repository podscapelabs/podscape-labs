/** Curated widget placement policy.
 * A widget is an interactive or glanceable unit, not a route shortcut.
 * Keep existing saved IDs stable. Groups organize libraries, not storage.
 */
export type WidgetPortal="home"|"manager"|"species"|"fun-zone"|"shop"|"index"|"owner-studio"|"community"|"field-guide"|"podbound"|"colony"|"colonies";
type Placement={group:string;purpose:string;placement:"required"|"optional"};
export const widgetPlacement={
 home:{
  shopRecent:{group:"Discover",purpose:"Recent published product updates",placement:"optional"},
  newVendors:{group:"Discover",purpose:"Most recently approved vendors",placement:"optional"},
  podbound:{group:"Play",purpose:"Latest published PodBound updates and card catalogue access",placement:"optional"},
  todayPlan:{group:"Personal",purpose:"Interactive personal to-do list with completed tasks, saved on this device",placement:"optional"},
  collectionSummary:{group:"Keep",purpose:"Recorded population, managed bins, collected species and wishlist totals with direct links",placement:"optional"},
  spotlight:{group:"Discover",purpose:"Curated PodScape highlights and photography",placement:"optional"},
  recent:{group:"Discover",purpose:"Recently updated content across PodScape",placement:"optional"},
  guides:{group:"Discover",purpose:"Continue reading field guides",placement:"optional"},
  pins:{group:"Discover",purpose:"Your saved species, games and colonies",placement:"optional"},
  colony:{group:"Keep",purpose:"Most recently updated colony and its recorded population",placement:"optional"},
  schedule:{group:"Keep",purpose:"Due, overdue and configured misting schedules saved on this device",placement:"optional"},
  progress:{group:"Personal",purpose:"See your keeper level and EXP",placement:"optional"},
  games:{group:"Play",purpose:"Three playable games from the live arcade catalogue",placement:"optional"},
  marketNews:{group:"Play",purpose:"Follow the latest fictional market headline",placement:"optional"},
  community:{group:"Discover",purpose:"Most recent published vendor highlight and community access",placement:"optional"},
 },
 manager:{
  watch:{group:"Your Colonies",purpose:"Choose a specific colony to monitor its recorded population and status",placement:"optional"},
  quickBin:{group:"Care & Activity",purpose:"Choose a colony, then open its care, note or population workflow",placement:"optional"},
  substrate:{group:"Your Colonies",purpose:"Calculate substrate volume in litres from internal dimensions",placement:"optional"},
  hero:{group:"Essentials",purpose:"Manager context and colony search",placement:"required"},
  tools:{group:"Essentials",purpose:"Always-available customizable shortcuts in the Manager portal header",placement:"required"},
  enclosures:{group:"Your Colonies",purpose:"Recently updated enclosure list",placement:"optional"},
  stats:{group:"Your Colonies",purpose:"Colony and population totals",placement:"optional"},
  insights:{group:"Your Colonies",purpose:"Breeding reports, zero recorded counts and recent population changes",placement:"optional"},
  care:{group:"Care & Activity",purpose:"Due and overdue misting, with inline care and schedule actions",placement:"optional"},
  activity:{group:"Care & Activity",purpose:"Recent care history",placement:"optional"},
 },
 species:{
  substrate:{group:"Care & Biology",purpose:"Interactive substrate volume calculator using your own enclosure dimensions",placement:"optional"},
  collection:{group:"My Species",purpose:"Collection status, adding bins and managing colonies",placement:"optional"},
  photos:{group:"My Species",purpose:"Your submitted and approved community photos",placement:"optional"},
  search:{group:"Explore Further",purpose:"Find species, genus or morph in the Index",placement:"optional"},
  care:{group:"Essentials",purpose:"Core husbandry at a glance",placement:"optional"},
  moisture:{group:"Essentials",purpose:"Moisture gradient and humidity",placement:"optional"},
  about:{group:"Essentials",purpose:"Compact species introduction",placement:"optional"},
  traits:{group:"Identification",purpose:"Distinctive species characteristics",placement:"optional"},
  taxonomy:{group:"Identification",purpose:"Names, origin and distribution",placement:"optional"},
  behaviour:{group:"Care & Biology",purpose:"Behavior, defenses and longevity",placement:"optional"},
  habitatAdvanced:{group:"Care & Biology",purpose:"Substrate, ventilation and habitat",placement:"optional"},
  nutrition:{group:"Care & Biology",purpose:"Diet and feeding considerations",placement:"optional"},
  breeding:{group:"Care & Biology",purpose:"Reproduction and development",placement:"optional"},
  guides:{group:"Explore Further",purpose:"Related guides for this species",placement:"optional"},
  sources:{group:"Explore Further",purpose:"Scientific references and research scope",placement:"optional"},
  personal:{group:"My Species",purpose:"Pin the current species to Home",placement:"optional"},
  navigation:{group:"My Species",purpose:"Legacy navigation links; use portal shortcuts",placement:"optional"}
 },
 index:{photoShowcase:{group:"Discover",purpose:"Browse real published species photography",placement:"optional"},discover:{group:"Discover",purpose:"Shuffle through published species you have not collected",placement:"optional"},catalogue:{group:"Discover",purpose:"Published profiles and organism groups",placement:"optional"},collection:{group:"My Species",purpose:"Your collected species and catalogue coverage",placement:"optional"},wishlist:{group:"My Species",purpose:"Species on your wishlist",placement:"optional"},featured:{group:"Discover",purpose:"Featured profile and genuine species photography",placement:"optional"}},
 "field-guide":{featured:{group:"Reading",purpose:"Start with a published recommended guide",placement:"optional"},latest:{group:"Reading",purpose:"Most recently updated published guides",placement:"optional"},topics:{group:"Explore",purpose:"Choose a topic and see its published guide count",placement:"optional"},discover:{group:"Explore",purpose:"Shuffle through published guides and filter by topic",placement:"optional"},overview:{group:"Explore",purpose:"Published guide count and covered topics",placement:"optional"},substrate:{group:"Keeper tools",purpose:"Calculate litres from internal enclosure dimensions and chosen substrate depth",placement:"optional"}},
 podbound:{overview:{group:"Card catalogue",purpose:"Published card totals and represented categories",placement:"optional"},artwork:{group:"Artwork",purpose:"Browse original published card art and artist credits",placement:"optional"},latest:{group:"Card catalogue",purpose:"Most recently updated published card",placement:"optional"},categories:{group:"Card catalogue",purpose:"Choose a category and browse its published cards",placement:"optional"},species:{group:"Real species",purpose:"Explore a published species linked to a revealed card",placement:"optional"},product:{group:"Shop",purpose:"Featured published PodBound product and listed price",placement:"optional"},game:{group:"The game",purpose:"Read about the tabletop strategy game",placement:"optional"},studio:{group:"The game",purpose:"Follow existing studio updates",placement:"optional"}},
 colonies:{overview:{group:"Collection",purpose:"Active bins, recorded population and collected species",placement:"optional"},recent:{group:"Collection",purpose:"Recently updated active bins and access to the full colony browser",placement:"optional"},population:{group:"Collection",purpose:"Recorded population and bins without a recorded count",placement:"optional"},saved:{group:"Collection",purpose:"Saved species without bins",placement:"optional"},archived:{group:"Collection",purpose:"Preserved archived bins",placement:"optional"},substrate:{group:"Keeper tools",purpose:"Calculate substrate volume in litres",placement:"optional"}},
 colony:{switcher:{group:"Keeper tools",purpose:"Switch between active colonies, browse this species and navigate previous or next bin",placement:"optional"},shortcuts:{group:"Care",purpose:"Existing colony care, schedule and QR tools",placement:"optional"},care:{group:"Care",purpose:"Last misted and fed dates from recorded care",placement:"optional"},population:{group:"Colony records",purpose:"Recorded population and breeding status",placement:"optional"},environment:{group:"Colony records",purpose:"Saved enclosure type, location and status",placement:"optional"},observations:{group:"Colony records",purpose:"Latest observation and access to notes",placement:"optional"},activity:{group:"Care",purpose:"Recent recorded colony activity",placement:"optional"},substrate:{group:"Keeper tools",purpose:"Calculate substrate volume from internal dimensions",placement:"optional"},photos:{group:"Keeper tools",purpose:"Open species photo gallery and colony photo submission",placement:"optional"}},
 community:{vendors:{group:"Explore",purpose:"Find independent breeders and hobby businesses",placement:"optional"},index:{group:"Explore",purpose:"Explore published species profiles",placement:"optional"},guides:{group:"Explore",purpose:"Read care and husbandry resources",placement:"optional"},games:{group:"Explore",purpose:"Open puzzles and games",placement:"optional"},lab:{group:"Studio",purpose:"Follow published studio projects and updates",placement:"optional"},facebook:{group:"Social",purpose:"Announcements and community news on Facebook",placement:"optional"},instagram:{group:"Social",purpose:"Photography and creative projects on Instagram",placement:"optional"},tiktok:{group:"Social",purpose:"PodScape short videos on TikTok",placement:"optional"},discord:{group:"Social",purpose:"Chat with fellow keepers on Discord",placement:"optional"},welcome:{group:"Studio",purpose:"About the PodScape community",placement:"optional"},roadmap:{group:"Studio",purpose:"Planned community spaces, not yet open",placement:"optional"}},
 "owner-studio":{themeQA:{group:"QA tools",purpose:"Show the floating theme tester",placement:"optional"},achievementQA:{group:"QA tools",purpose:"Preview achievement banners without awarding EXP",placement:"optional"},registrations:{group:"Analytics",purpose:"Seven-day registration trend with actual daily counts",placement:"optional"},milestone:{group:"Analytics",purpose:"Copy a shareable aggregate organism and bin milestone",placement:"optional"},community:{group:"Analytics",purpose:"Recorded populations, active bins and keeper accounts",placement:"optional"},activity:{group:"Analytics",purpose:"Registrations and keeper log entries",placement:"optional"},collection:{group:"Analytics",purpose:"Community collection and wishlist entries",placement:"optional"}},
 shop:{
  history:{group:"Account",purpose:"Recent purchases when checkout and order history are connected",placement:"optional"},
  budget:{group:"Catalogue",purpose:"Find published products within a chosen Canadian dollar budget",placement:"optional"},
  featured:{group:"Discover",purpose:"Featured published products, with artwork and prices",placement:"optional"},
  categories:{group:"Discover",purpose:"Browse catalogue categories and published listing counts",placement:"optional"},
  recent:{group:"Discover",purpose:"Most recently updated published products",placement:"optional"},
  availability:{group:"Catalogue",purpose:"Current published listing availability, with filtered catalogue links",placement:"optional"},
  vendors:{group:"Community",purpose:"Approved vendor directory highlights and listing count",placement:"optional"}
 },
 "fun-zone":{
  gameCoverage:{group:"My Arcade",purpose:"Track distinct games with recorded completions and how many remain",placement:"optional"},
  surprise:{group:"Discover Games",purpose:"Shuffle through playable games and choose a category in Large",placement:"optional"},
  rankings:{group:"My Arcade",purpose:"Swipe through Arcade, Lifetime EXP and three market leaderboards at a glance",placement:"optional"},
  featured:{group:"Discover Games",purpose:"Featured games and quick launches",placement:"optional"},
  categories:{group:"Discover Games",purpose:"Browse available games by type",placement:"optional"},
  favourites:{group:"My Arcade",purpose:"Launch saved favourite games",placement:"optional"},
  progress:{group:"My Arcade",purpose:"EXP and completed puzzles",placement:"optional"},
  exchange:{group:"Pod Exchange",purpose:"Fictional market watchlist only; trading stays in the Exchange",placement:"optional"},
 }
} as const satisfies Record<WidgetPortal,Record<string,Placement>>;
export const portalWidgetGroups={
 home:["Discover","Keep","Personal","Play"],
 manager:["Essentials","Your Colonies","Care & Activity"],
 species:["Essentials","Identification","Care & Biology","Explore Further","My Species"],
 index:["Discover","My Species"],
 "owner-studio":["Desks","Analytics","QA tools"],
 colonies:["Collection","Keeper tools"],
 colony:["Care","Colony records","Keeper tools"],
 community:["Explore","Social","Studio"],
 "field-guide":["Reading","Explore","Keeper tools"],
 podbound:["Card catalogue","Artwork","Real species","Shop","The game"],
 shop:["Discover","Catalogue","Community","Account"],
 "fun-zone":["Discover Games","My Arcade","Pod Exchange"]
} as const;
export function widgetAllowed(portal:WidgetPortal,id:string):boolean{
 return id in widgetPlacement[portal]||(portal==="fun-zone"&&id.startsWith("game:"))||(portal==="owner-studio"&&id.startsWith("desk:"));
}
export function widgetGroup(portal:WidgetPortal,id:string):string|null{
 if(portal==="fun-zone"&&id.startsWith("game:"))return "Pin a Game";
 if(portal==="owner-studio"&&id.startsWith("desk:"))return "Desks";
 const entries=widgetPlacement[portal] as Record<string,Placement>;
 return entries[id]?.group??null;
}
export function widgetPurpose(portal:WidgetPortal,id:string):string{
 const entries=widgetPlacement[portal] as Record<string,Placement>;
 return entries[id]?.purpose??"";
}
export function widgetRequired(portal:WidgetPortal,id:string):boolean{
 const entries=widgetPlacement[portal] as Record<string,Placement>;
 return entries[id]?.placement==="required";
}
