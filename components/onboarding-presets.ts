import type {PodscapeIconName} from "./PodscapeLineIcon";
import {homeWidgetNames} from "./workspace-widget-labels";
import {initialHome, initialBottom, cleanPreference} from "./navigation-customization";
import {chooseThemePreference} from "@/lib/theme-runtime";
import {THEME_IDS, type ThemePreference} from "@/lib/theme-registry";

/**
 * Starter choices are deliberately additive to PodScape's existing layouts.
 * Presets never write anything until the visitor explicitly applies one.
 */
export type StarterFocus = "balanced" | "explorer" | "keeper" | "collector" | "play";
export type StarterAppearance = "keep" | ThemePreference;
export type StarterChoice = {
 id:StarterFocus;title:string;description:string;icon:PodscapeIconName;
 visible:string[];homeShortcuts:string[];bottomShortcuts:string[];preview:{label:string;icon:PodscapeIconName}[];
};
export const homeWidgetOrder = ["greeting","shortcuts","spotlight","recent","progress","collectionSummary","shopRecent","newVendors","colony","games","schedule","guides","community","pins","marketNews","todayPlan","podbound"] as const;
export const starterChoices:StarterChoice[] = [
 {id:"balanced",title:"Balanced",description:"A little of everything, with fresh discoveries first.",icon:"home",
 visible:["spotlight","recent","progress","collectionSummary","shopRecent","newVendors"],homeShortcuts:[...initialHome],bottomShortcuts:[...initialBottom],
 preview:[{label:homeWidgetNames.recent,icon:"news"},{label:"Quick Shortcuts",icon:"grid"},{label:"Discovery Hero",icon:"leaf"}]},
 {id:"explorer",title:"Explorer",description:"Explore species, read care guides, and save favourites.",icon:"leaf",
 visible:["recent","guides","pins"],homeShortcuts:["ledger","guides","search","shop","community","podbound"],bottomShortcuts:["home","ledger","search","guides","menu"],
 preview:[{label:homeWidgetNames.recent,icon:"news"},{label:homeWidgetNames.guides,icon:"book"},{label:homeWidgetNames.pins,icon:"bookmark"}]},
 {id:"keeper",title:"Keeper",description:"Put your colonies, care schedule and progress up front.",icon:"jar",
 visible:["collectionSummary","colony","schedule","progress","recent"],homeShortcuts:["manager","quick-care","multi-care","collection","scan","schedule"],bottomShortcuts:["home","manager","scan","collection","menu"],
 preview:[{label:homeWidgetNames.colony,icon:"jar"},{label:homeWidgetNames.schedule,icon:"calendar"},{label:homeWidgetNames.progress,icon:"achievement"}]},
 {id:"collector",title:"Collector",description:"Keep favourite species and your own colonies close.",icon:"bookmark",
 visible:["collectionSummary","pins","colony","recent"],homeShortcuts:["ledger","index-collection","wishlist","manager","shop","guides"],bottomShortcuts:["home","ledger","index-collection","shop","menu"],
 preview:[{label:homeWidgetNames.pins,icon:"bookmark"},{label:homeWidgetNames.colony,icon:"jar"},{label:homeWidgetNames.recent,icon:"news"}]},
 {id:"play",title:"Puzzle Lover",description:"Lead with Fun Zone games and achievement progress.",icon:"gamepad",
 visible:["games","progress","recent"],homeShortcuts:["fun-zone","progress","podbound","ledger","community","guides"],bottomShortcuts:["home","fun-zone","progress","podbound","menu"],
 preview:[{label:homeWidgetNames.games,icon:"gamepad"},{label:homeWidgetNames.progress,icon:"achievement"},{label:homeWidgetNames.recent,icon:"news"}]}
];

export const onboardingLayoutKey = "podscape-home-widgets-v3";
export const previousOnboardingLayoutKey = "podscape-home-widgets-v2";
export const onboardingHomeNavKey = "podscape-nav-v1-home";
export const onboardingBottomNavKey = "podscape-nav-v1-bottom";
export type StarterPreferenceOptions = {
 focus:StarterFocus|null;
 widgets?:string[];
 homeSlots?:string[];
 bottomSlots?:string[];
 isOwner?:boolean;
 userId?:string|null;
 appearance:StarterAppearance;
 shortcuts:boolean;
};

/**
 * Apply the selected starter as a single explicit choice. An existing layout
 * remains untouched when focus is null. Appearance is applied only on Finish.
 * Storage is staged before dispatching events so a failed write can roll back.
 */
export function applyStarterPreferences(options:StarterPreferenceOptions):boolean{
 const chosen=starterChoices.find(item=>item.id===options.focus);
 if((options.focus!==null&&!chosen)||!["keep","system",...THEME_IDS].includes(options.appearance))return false;
 const suffix=":"+(options.userId||"guest");
 const layoutKey=onboardingLayoutKey+suffix,homeNavKey=onboardingHomeNavKey+suffix,bottomNavKey=onboardingBottomNavKey+suffix;
 const keys=[layoutKey,homeNavKey,bottomNavKey,"podscape-theme"] as const;
 const before=new Map<string,string|null>();
 try{
  for(const key of keys)before.set(key,localStorage.getItem(key));
  const saved=JSON.parse(localStorage.getItem(layoutKey)||(!options.userId?localStorage.getItem(previousOnboardingLayoutKey):null)||"null") as {order?:unknown;visible?:unknown}|null;
  const known=new Set<string>(homeWidgetOrder);
  const current=Array.isArray(saved?.order)?saved.order.filter((id):id is string=>typeof id==="string"&&known.has(id)):[];
  // A chosen starter is a deliberate reorder of the optional widgets; core
  // greeting and shortcuts stay in the fixed portal header.
  const core=["greeting","shortcuts"];
  if(options.widgets!==undefined||chosen){
   const visible=[...new Set(options.widgets??chosen?.visible??[])].filter(id=>known.has(id)&&!core.includes(id));
   const order=[...new Set(chosen?[...core,...visible,...current,...homeWidgetOrder]:[...current,...homeWidgetOrder])];
   localStorage.setItem(layoutKey,JSON.stringify({order,visible}));
  }
  if(options.homeSlots||(options.shortcuts&&chosen))localStorage.setItem(homeNavKey,JSON.stringify(cleanPreference(options.homeSlots??chosen!.homeShortcuts,"home",options.isOwner)));
  if(options.bottomSlots||(options.shortcuts&&chosen))localStorage.setItem(bottomNavKey,JSON.stringify(cleanPreference(options.bottomSlots??chosen!.bottomShortcuts,"bottom",options.isOwner)));
  if(options.appearance!=="keep")chooseThemePreference(options.appearance);
 }catch{
  for(const [key,value] of before){
   try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}
  }
  return false;
 }
 window.dispatchEvent(new Event("podscape-home-widgets-changed"));
 if(options.shortcuts||options.homeSlots||options.bottomSlots){
  for(const area of ["home","bottom"])window.dispatchEvent(new CustomEvent("podscape-nav-updated",{detail:{area}}));
 }
 return true;
}
