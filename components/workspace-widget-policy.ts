/** Curated widget placement policy.
 * A widget is an interactive or glanceable unit, not a route shortcut.
 * Keep existing saved IDs stable. Groups organize libraries, not storage.
 */
export type WidgetPortal="market"|"account"|"achievements"|"analytics"|"home"|"manager"|"species"|"fun-zone"|"shop"|"index"|"owner-studio"|"community"|"field-guide"|"podbound"|"colony"|"colonies";
type Placement={group:string;purpose:string;placement:"required"|"optional"};
export const widgetPlacement={
 market:{speciesValue:{group:"Pricing",purpose:"Average asking price per pod",placement:"optional"},marketRange:{group:"Pricing",purpose:"Compare current culture prices",placement:"optional"},marketCoverage:{group:"Evidence",purpose:"Seller and listing coverage",placement:"optional"}},
 account:{level:{group:"Progress",purpose:"Current keeper level",placement:"optional"},experience:{group:"Progress",purpose:"Lifetime EXP",placement:"optional"},member:{group:"Profile",purpose:"Membership date",placement:"optional"},profile:{group:"Profile",purpose:"Your username",placement:"optional"},security:{group:"Profile",purpose:"Email confirmation status",placement:"optional"},notifications:{group:"Updates",purpose:"Latest account notification",placement:"optional"},showcase:{group:"Progress",purpose:"Selected earned badges",placement:"optional"},appearance:{group:"Preferences",purpose:"Change appearance",placement:"optional"}},
 achievements:{speciesMasteries:{group:"Achievements",purpose:"Species with earned dynamic milestones",placement:"optional"},showcase:{group:"Achievements",purpose:"Choose three earned achievements to feature locally",placement:"optional"},molt:{group:"Progression",purpose:"Lifetime EXP translated into repeatable prestige cycles",placement:"optional"},nearby:{group:"Achievements",purpose:"Closest measurable unfinished milestones",placement:"optional"},mastery:{group:"Achievements",purpose:"Earned tiers in tracked mastery families",placement:"optional"},rarity:{group:"Achievements",purpose:"Rarity distribution of classified earned achievements",placement:"optional"},rarest:{group:"Achievements",purpose:"Rarest classified earned achievement",placement:"optional"},level:{group:"Progression",purpose:"Current keeper level",placement:"optional"},experience:{group:"Progression",purpose:"Lifetime earned EXP",placement:"optional"},unlocks:{group:"Achievements",purpose:"Recorded achievement unlocks",placement:"optional"},recent:{group:"Achievements",purpose:"Latest earned achievement",placement:"optional"}},
 analytics:{online:{group:"Growth",purpose:"Approximate connected browser sessions",placement:"optional"},registered:{group:"Accounts",purpose:"All created accounts",placement:"optional"},confirmed:{group:"Accounts",purpose:"Verified email",placement:"optional"},daily:{group:"Growth",purpose:"Rolling 24 hours",placement:"optional"},weekly:{group:"Growth",purpose:"Rolling seven days",placement:"optional"},monthly:{group:"Growth",purpose:"Rolling 30 days",placement:"optional"},isopods:{group:"Keeper community",purpose:"Keeper-entered estimates in active bins",placement:"optional"},springtails:{group:"Keeper community",purpose:"Keeper-entered estimates in active bins",placement:"optional"},population:{group:"Keeper community",purpose:"All recorded organisms in active bins",placement:"optional"},keepers:{group:"Keeper community",purpose:"Accounts with active bins",placement:"optional"},bins:{group:"Keeper community",purpose:"Non-archived bins",placement:"optional"},species:{group:"Keeper community",purpose:"Distinct catalogue IDs in bins",placement:"optional"},logs:{group:"Operations",purpose:"Recorded keeper log entries",placement:"optional"},recentLogs:{group:"Operations",purpose:"Last 30 days",placement:"optional"},collections:{group:"Keeper community",purpose:"Saved entries across accounts",placement:"optional"},wishlists:{group:"Keeper community",purpose:"Saved entries across accounts",placement:"optional"},average:{group:"Keeper community",purpose:"Rounded recorded population per bin",placement:"optional"},profiles:{group:"Accounts",purpose:"Member profile records",placement:"optional"},testers:{group:"Operations",purpose:"Approved early access testers",placement:"optional"},confirmation:{group:"Accounts",purpose:"Share of registered accounts with confirmed email",placement:"optional"},accounts:{group:"Accounts",purpose:"Registered and confirmed accounts and recent growth",placement:"optional"},keeper:{group:"Keeper community",purpose:"Population, bins, logs and saved collections",placement:"optional"},growth:{group:"Growth",purpose:"Online presence and daily registration trend",placement:"optional"},operations:{group:"Operations",purpose:"Profiles, testers and confirmation rate",placement:"optional"}},
 home:{
  index:{group:"Discover",purpose:"Browse the featured isopod and its species description",placement:"optional"},
  shopRecent:{group:"Discover",purpose:"Recent published product updates",placement:"optional"},
  newVendors:{group:"Discover",purpose:"Most recently approved vendors",placement:"optional"},
  podbound:{group:"Play",purpose:"Latest published PodBound updates and card catalogue access",placement:"optional"},
  todayPlan:{group:"Personal",purpose:"Interactive personal to-do list with completed tasks, saved on this device",placement:"optional"},
  collectionSummary:{group:"Keep",purpose:"Recorded population, managed bins, collected species and wishlist totals with direct links",placement:"optional"},
  spotlight:{group:"Discover",purpose:"Curated PodScape highlights and photography",placement:"required"},
  recent:{group:"Discover",purpose:"Recently updated content across PodScape",placement:"optional"},
  guides:{group:"Discover",purpose:"Continue reading field guides",placement:"optional"},
  pins:{group:"Discover",purpose:"Your saved species, games and colonies",placement:"optional"},
  colony:{group:"Keep",purpose:"Most recently updated colony and its recorded population",placement:"optional"},
  schedule:{group:"Keep",purpose:"Due, overdue and configured misting schedules saved on this device",placement:"optional"},
  progress:{group:"Personal",purpose:"See your keeper level and EXP",placement:"optional"},
  games:{group:"Play",purpose:"Three playable games from the live arcade catalogue",placement:"optional"},
  marketNews:{group:"Play",purpose:"Follow the latest fictional market headline",placement:"optional"},
  community:{group:"Discover",purpose:"Latest published community announcement and community access",placement:"optional"},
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
  marketValue:{group:"Market Insights",purpose:"Average asking price per individual",placement:"optional"},
  substrate:{group:"Care & Biology",purpose:"Interactive substrate volume calculator using your own enclosure dimensions",placement:"optional"},
  photos:{group:"My Species",purpose:"Your submitted and approved community photos",placement:"optional"},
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
  sources:{group:"Explore Further",purpose:"Scientific references and research scope",placement:"optional"}
 },
 index:{photoShowcase:{group:"Discover",purpose:"Browse real published species photography",placement:"optional"},discover:{group:"Discover",purpose:"Shuffle through published species you have not collected",placement:"optional"},catalogue:{group:"Discover",purpose:"Published profiles and organism groups",placement:"optional"},collection:{group:"My Species",purpose:"Your collected species and catalogue coverage",placement:"optional"},wishlist:{group:"My Species",purpose:"Species on your wishlist",placement:"optional"},featured:{group:"Discover",purpose:"Featured profile and genuine species photography",placement:"optional"}},
 "field-guide":{featured:{group:"Reading",purpose:"Start with a published recommended guide",placement:"optional"},latest:{group:"Reading",purpose:"Most recently updated published guides",placement:"optional"},discover:{group:"Explore",purpose:"Shuffle through published guides and filter by topic",placement:"optional"},substrate:{group:"Keeper tools",purpose:"Calculate litres from internal enclosure dimensions and chosen substrate depth",placement:"optional"}},
 podbound:{artwork:{group:"Artwork",purpose:"Browse original published card art and artist credits",placement:"optional"},latest:{group:"Card catalogue",purpose:"Most recently updated published card",placement:"optional"},species:{group:"Real species",purpose:"Explore a published species linked to a revealed card",placement:"optional"},product:{group:"Shop",purpose:"Featured published PodBound product and listed price",placement:"optional"},studio:{group:"The game",purpose:"Follow existing studio updates",placement:"optional"}},
 colonies:{marketValue:{group:"Monitor",purpose:"Estimated total collection value from recorded population and retail evidence",placement:"optional"},myBins:{group:"Monitor",purpose:"Automatically rotate through your active bins",placement:"optional"},marketCoverage:{group:"Monitor",purpose:"Share of recorded individuals with regional price evidence",placement:"optional"},marketLeaders:{group:"Monitor",purpose:"Highest estimated species values in your collection",placement:"optional"},marketEvidence:{group:"Monitor",purpose:"Seller depth and listing observations behind collection estimates",placement:"optional"},care:{group:"Maintain",purpose:"Due and overdue scheduled care",placement:"optional"},activity:{group:"Maintain",purpose:"Recent recorded care",placement:"optional"},overview:{group:"Monitor",purpose:"Active bins and recorded population",placement:"optional"},insights:{group:"Monitor",purpose:"Saved breeding status across active colonies",placement:"optional"},watch:{group:"Monitor",purpose:"Monitor a selected colony",placement:"optional"},population:{group:"Monitor",purpose:"Recorded population and changes in recent logs",placement:"optional"},substrate:{group:"Prepare",purpose:"Calculate substrate from species depth and internal bin dimensions",placement:"optional"},gradient:{group:"Prepare",purpose:"Species moisture coverage and humidity reference",placement:"optional"},feedingEssentials:{group:"Prepare",purpose:"General isopod feeding staples",placement:"optional"}},
 colony:{speciesTotalValue:{group:"Colony records",purpose:"Combined estimated value across active bins of the same species",placement:"optional"},colonyMarketValue:{group:"Colony records",purpose:"Estimate recorded colony value using regional retail prices",placement:"optional"},care:{group:"Care",purpose:"Last misted and fed dates from recorded care",placement:"optional"},population:{group:"Colony records",purpose:"Recorded population and breeding status",placement:"optional"},environment:{group:"Colony records",purpose:"Saved enclosure type, location and status",placement:"optional"},observations:{group:"Colony records",purpose:"Latest observation and access to notes",placement:"optional"},activity:{group:"Care",purpose:"Recent recorded colony activity",placement:"optional"},substrate:{group:"Keeper tools",purpose:"Calculate substrate volume from internal dimensions",placement:"optional"},photos:{group:"Keeper tools",purpose:"Open species photo gallery and colony photo submission",placement:"optional"}},
 community:{facebookGroups:{group:"Social",purpose:"Discover curated independent Facebook keeper groups",placement:"optional"},roadmap:{group:"Studio",purpose:"Planned community spaces, not yet open",placement:"optional"}},
 "owner-studio":{myDesks:{group:"Desks",purpose:"Quick access to owner desks and permanent directory",placement:"optional"},themeQA:{group:"QA tools",purpose:"Show the floating theme tester",placement:"optional"},achievementQA:{group:"QA tools",purpose:"Preview achievement banners without awarding EXP",placement:"optional"},registrations:{group:"Analytics",purpose:"Seven-day registration trend with actual daily counts",placement:"optional"},milestone:{group:"Analytics",purpose:"Copy a shareable aggregate organism and bin milestone",placement:"optional"},community:{group:"Analytics",purpose:"Recorded populations, active bins and keeper accounts",placement:"optional"},activity:{group:"Analytics",purpose:"Registrations and keeper log entries",placement:"optional"},collection:{group:"Analytics",purpose:"Community collection and wishlist entries",placement:"optional"}},
 shop:{
  sale:{group:"Catalogue",purpose:"Browse active discounted products and savings",placement:"optional"},
  history:{group:"Account",purpose:"Recent purchases when checkout and order history are connected",placement:"optional"},
  budget:{group:"Catalogue",purpose:"Generate randomized available culture bundles within a preferred-currency budget",placement:"optional"},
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
 market:["Pricing","Evidence"],
 account:["Profile","Progress","Updates","Preferences"],
 achievements:["Progression","Achievements"],
 home:["Discover","Keep","Personal","Play"],
 manager:["Essentials","Your Colonies","Care & Activity"],
 species:["Essentials","Identification","Care & Biology","Explore Further","My Species","Market Insights"],
 index:["Discover","My Species"],
 analytics:["Accounts","Keeper community","Growth","Operations"],
 "owner-studio":["Desks","Analytics","QA tools"],
 colonies:["Maintain","Monitor","Prepare"],
 colony:["Care","Colony records","Keeper tools"],
 community:["Explore","Social","Studio"],
 "field-guide":["Reading","Explore","Keeper tools"],
 podbound:["Card catalogue","Artwork","Real species","Shop","The game"],
 shop:["Discover","Catalogue","Community","Account"],
 "fun-zone":["Discover Games","My Arcade","Pod Exchange"]
} as const;
export function widgetAllowed(portal:WidgetPortal,id:string):boolean{
 return Object.prototype.hasOwnProperty.call(widgetPlacement[portal],id)||(portal==="fun-zone"&&id.startsWith("game:"))||(portal==="owner-studio"&&id.startsWith("desk:"));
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

/** Discovery recommendations only; never modify a user's saved layout. */
export const portalWidgetRecommendations:Record<WidgetPortal,readonly string[]>={
 market:["speciesValue","marketRange","marketCoverage"],
 account:["profile","level","showcase"],
 achievements:["level","speciesMasteries","nearby"],
 analytics:["accounts","keeper","growth"],
 home:["collectionSummary","recent","todayPlan"],
 manager:["quickBin","care","substrate"],
 species:["care","moisture","photos"],
 index:["discover","collection","wishlist"],
 "owner-studio":["myDesks","registrations","community"],
 community:["roadmap"],
 "field-guide":["featured","discover","substrate"],
 podbound:["artwork","latest","species"],
 colonies:["myBins","care","marketLeaders"],
 colony:["care","population","environment"],
 shop:["recent","vendors","sale"],
 "fun-zone":["surprise","favourites","progress"]
};
export function widgetRecommended(portal:WidgetPortal,id:string):boolean{
 return portalWidgetRecommendations[portal].includes(id);
}

/** Existing compatible placements, retaining each portal's persisted widget ID. */
export const companionWidgetPlacements={
 substrate:{manager:"substrate",colonies:"substrate",colony:"substrate",species:"substrate","field-guide":"substrate"},
 colonyWatch:{manager:"watch",colonies:"watch"},
 vendorDiscovery:{home:"newVendors",shop:"vendors"},
 achievementShowcase:{account:"showcase",achievements:"showcase"},
 collectionOverview:{home:"collectionSummary",colonies:"overview"},
 marketValue:{market:"speciesValue",colonies:"marketLeaders",colony:"colonyMarketValue"},
 careActivity:{manager:"activity",colonies:"activity",colony:"activity"}
} as const satisfies Record<string,Partial<Record<WidgetPortal,string>>>;
export function widgetCompanion(portal:WidgetPortal,id:string):boolean{
 return Object.values(companionWidgetPlacements).some(placements=>(placements as Partial<Record<WidgetPortal,string>>)[portal]===id);
}
export function widgetLibraryGroup(portal:WidgetPortal,id:string,added:boolean):string{
 if(!added&&widgetRecommended(portal,id))return "Recommended";
 if(!added&&widgetCompanion(portal,id))return "Companion widgets";
 return widgetGroup(portal,id)||"Other";
}

/** Superseded individual metrics remain available to existing layouts.
 * Do not remove their IDs from the placement registry or saved layout normalization.
 */
const consolidatedWidgets:Partial<Record<WidgetPortal,readonly string[]>>={
 analytics:["online","registered","confirmed","daily","weekly","monthly","isopods","springtails","population","keepers","bins","species","logs","recentLogs","collections","wishlists","average","profiles","testers","confirmation"],
};
export function widgetDiscoverable(portal:WidgetPortal,id:string,added:boolean):boolean{
 return added||!consolidatedWidgets[portal]?.includes(id);
}
