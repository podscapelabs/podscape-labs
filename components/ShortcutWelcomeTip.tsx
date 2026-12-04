"use client";
import { useEffect, useRef, useState } from "react";
import { recordExperienceAction } from "./experience-achievements";
import { PodscapeLineIcon, type PodscapeIconName } from "./PodscapeLineIcon";
import { applyStarterPreferences, starterChoices, type StarterFocus, type StarterAppearance } from "./onboarding-presets";
import {THEMES} from "@/lib/theme-registry";
import {choiceById,portalDirectory,availableNavigationChoices,navigationGroups,readPreference,swapNavigationSlot} from "./navigation-customization";
import {homeWidgetNames} from "./workspace-widget-labels";
import {homeWidgetOrder,onboardingLayoutKey,previousOnboardingLayoutKey} from "./onboarding-presets";
import styles from "./ShortcutWelcomeTip.module.css";

const steps:{icon:PodscapeIconName;eyebrow:string;title:string;body:string}[]=[
 {icon:"creative",eyebrow:"WELCOME TO YOUR LITTLE WORLD",title:"Your hobby. Your space.",body:"Pick a theme for your personal PodScape. You can change it anytime."},
 {icon:"search",eyebrow:"DISCOVER THE PORTALS",title:"Everything has its place.",body:"Portals are dedicated spaces within PodScape. Each has its own purpose, content and tools."},
 {icon:"edit",eyebrow:"MAKE IT YOURS",title:"Choose your six shortcuts.",body:"Shortcuts take you directly to a portal or individual tool. Press and hold any portal shortcut to change or rearrange it later."},
 {icon:"grid",eyebrow:"YOUR SPACE, YOUR PRIORITIES",title:"Choose your starting dashboard.",body:"What brings you here? Pick a starting point, or keep your current layout. Every portal stays available and you can rearrange things anytime."},
 {icon:"menu",eyebrow:"ALWAYS WITHIN REACH",title:"Choose your navigation.",body:"Five navigation slots follow you throughout PodScape. Choose the places you visit most."},
 {icon:"check",eyebrow:"READY TO EXPLORE",title:"Welcome to your PodScape.",body:"Your portals, shortcuts, widgets and navigation work together. Make changes whenever your hobby evolves."}
];
type Focus=StarterFocus|null;
const proofFocus:Record<StarterFocus,"default"|"discover"|"keep"|"collect"|"play">={
 balanced:"default",explorer:"discover",keeper:"keep",collector:"collect",play:"play"
};
const widgetLabels:Record<string,string>={...homeWidgetNames,hero:"Featured Discovery",spotlight:"PodScape Spotlight",marketNews:"Market News"};
export function ShortcutWelcomeTip({userId,isOwner=false}:{userId:string|null;isOwner?:boolean}){
 const [step,setStep]=useState(0);
 const [visible,setVisible]=useState(false);
 const skipped=false;
 const [focus,setFocus]=useState<Focus>(null);
 const [appearance,setAppearance]=useState<StarterAppearance>("keep");
 const [applyShortcuts,setApplyShortcuts]=useState(false);
 const [homeSlots,setHomeSlots]=useState<string[]|undefined>(undefined);
 const [bottomSlots,setBottomSlots]=useState<string[]|undefined>(undefined);
 const [widgets,setWidgets]=useState<string[]|undefined>(undefined);
 const [notice,setNotice]=useState("");
 const modalRef=useRef<HTMLElement|null>(null);
 const opener=useRef<HTMLElement|null>(null);
 const storageKey=userId?"podscape-onboarding-v2:"+userId:"";
 useEffect(()=>{
  if(!storageKey)return;
  try{
   const mode=new URLSearchParams(window.location.search).get("onboarding");
   setVisible(mode==="1"||localStorage.getItem(storageKey)!=="seen");
  }catch{}
 },[storageKey]);
 useEffect(()=>{
  if(!storageKey)return;
  const replay=()=>{
   setStep(0);setFocus(null);setAppearance("keep");
   setHomeSlots(undefined);setBottomSlots(undefined);setWidgets(undefined);setApplyShortcuts(false);setNotice("");setVisible(true);
  };
  window.addEventListener("podscape-open-onboarding",replay);
  return ()=>window.removeEventListener("podscape-open-onboarding",replay);
 },[storageKey]);
 const dismiss=()=>{
  if(storageKey)try{localStorage.setItem(storageKey,"seen")}catch{}
  setVisible(false);
  const url=new URL(window.location.href);if(url.searchParams.has("onboarding")){url.searchParams.delete("onboarding");window.history.replaceState(null,"",url.pathname+url.search+url.hash)}
  opener.current?.focus();
 };

 const finish=()=>{
  // Selecting Keep current layout must never overwrite an existing widget layout.
  if(!applyStarterPreferences({focus,appearance,shortcuts:applyShortcuts,widgets,homeSlots,bottomSlots,isOwner,userId})){
   setNotice("Your settings could not be saved. Your previous preferences are unchanged.");return;
  }
  if(!skipped)void recordExperienceAction("onboarding_complete",{
   steps:["welcome","portals","editing","layout","appearance"],focus:focus?proofFocus[focus]:"default"
  });
  dismiss();
 };
 useEffect(()=>{
  if(!visible)return;
  opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const previous=document.body.style.overflow;
  document.body.style.overflow="hidden";
  requestAnimationFrame(()=>modalRef.current?.querySelector<HTMLElement>("button")?.focus());
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==="Escape"){event.preventDefault();dismiss();}
   if(event.key!=="Tab")return;
   const fields=Array.from(modalRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),select:not([disabled])")||[]);
   if(!fields.length)return;
   const first=fields[0],last=fields[fields.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  };
  document.addEventListener("keydown",onKey);
  return ()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",onKey);};
 },[visible]);
 if(!visible)return null;
 const current=steps[step];
 const selected=starterChoices.find(choice=>choice.id===focus);
 const currentWidgets=()=>{try{const current=localStorage.getItem(onboardingLayoutKey+":"+(userId||"guest"));const previous=!userId?localStorage.getItem(previousOnboardingLayoutKey):null;const saved=JSON.parse(current||previous||"null");if(Array.isArray(saved?.visible))return [...new Set<string>([...(current?[]:["hero","spotlight"]),...saved.visible])].filter(id=>id in widgetLabels);}catch{}return ["hero","spotlight","recent"];};
 const slotEditor=(area:"home"|"bottom")=>{const draft=area==="home"?homeSlots:bottomSlots;const setter=area==="home"?setHomeSlots:setBottomSlots;const ids=draft??(applyShortcuts&&selected?(area==="home"?selected.homeShortcuts:selected.bottomShortcuts):readPreference(area,isOwner,userId));const choices=availableNavigationChoices(isOwner).filter(item=>!item.planned||ids.includes(item.id));return <div className={styles.slotEditor}>{ids.map((id,index)=><label key={index}><span>{index+1}. {choiceById.get(id)?.label}</span><select aria-label={`Choose ${area} slot ${index+1}`} value={id} onChange={e=>setter(swapNavigationSlot(ids,index,e.target.value))}>{navigationGroups.filter(group=>choices.some(item=>item.group===group)).map(group=><optgroup key={group} label={group}>{choices.filter(item=>item.group===group).map(item=><option key={item.id} value={item.id}>{item.label}{ids.includes(item.id)&&item.id!==id?" (swap)":""}</option>)}</optgroup>)}</select></label>)}<button type="button" className={styles.keepSlots} onClick={()=>{setter(readPreference(area,isOwner))}}>Keep existing {area==="home"?"shortcuts":"navigation"}</button></div>;};
 return <div className={styles.scrim}>
  <section className={styles.dialog} ref={modalRef} data-onboarding-dialog role="dialog" aria-modal="true" aria-labelledby="customize-welcome-title" aria-describedby="customize-welcome-description">
   <div className={styles.tourTop}>
    <span>WELCOME / {String(step+1).padStart(2,"0")} OF {String(steps.length).padStart(2,"0")}</span>
    <button type="button" onClick={dismiss}>{"Skip setup"}</button>
   </div>
   <div className={styles.tourBody} key={step}>
   <div className={styles.icon} aria-hidden="true"><PodscapeLineIcon name={current.icon}/></div>
   <p className={styles.eyebrow}>{current.eyebrow}</p>
   <h2 id="customize-welcome-title">{current.title}</h2>
   <p id="customize-welcome-description">{current.body}</p>
   
   {step===1?<div className={styles.portalGrid} aria-label="Your available portals">
    {portalDirectory.map(portal=>{const item=choiceById.get(portal.id);return item?<div key={item.id}><PodscapeLineIcon name={item.icon}/><strong>{item.label}</strong><small>{portal.purpose}</small></div>:null})}
   </div>:null}
   {step===2?slotEditor("home"):null}
   {step===4?slotEditor("bottom"):null}
   {step===3?<div className={styles.setup}>
    <fieldset className={styles.layoutChoices}><legend>Start with what matters to you</legend>
     <div className={styles.presetGrid}>
      <label className={styles.presetTile} data-selected={focus===null}>
       <input type="radio" name="podscape-starting-layout" checked={focus===null} onChange={()=>{setFocus(null);setWidgets(undefined);setApplyShortcuts(false)}}/>
       <span className={styles.presetTileIcon}><PodscapeLineIcon name="home"/></span>
       <strong>Keep current</strong>
       <small>Nothing overwritten</small>
      </label>
      {starterChoices.map(choice=><label key={choice.id} className={styles.presetTile} data-selected={focus===choice.id}>
       <input type="radio" name="podscape-starting-layout" checked={focus===choice.id} onChange={()=>{setFocus(choice.id);setWidgets(undefined)}}/>
       <span className={styles.presetTileIcon}><PodscapeLineIcon name={choice.icon}/></span>
       <strong>{choice.title}</strong>
       <small>{choice.id==="balanced"?"A little of everything":choice.id==="explorer"?"Species & guides":choice.id==="keeper"?"Colonies & care":choice.id==="collector"?"Wishlist & collections":"Games & EXP"}</small>
      </label>)}
     </div>
    </fieldset>
    <div className={styles.presetPreview} aria-live="polite" aria-label={selected?selected.title+" dashboard preview":"Current dashboard preview"}>
     <div className={styles.previewHeading}>
      <strong>{selected?selected.title+" dashboard":"Your current dashboard"}</strong>
      <small>{selected?"Included Home widgets":"Preserves your saved arrangement"}</small>
     </div>
     {selected?<div className={styles.previewWidgets}>{selected.preview.map(item=><span key={item.label}><PodscapeLineIcon name={item.icon}/><small>{item.label}</small></span>)}</div>:
      <div className={styles.keepPreview}><PodscapeLineIcon name="check"/><p>Everything stays the way you have it. You can still choose individual widgets below.</p></div>}
     {selected?<label className={styles.presetCheckbox}><input type="checkbox" checked={applyShortcuts} onChange={event=>{setApplyShortcuts(event.target.checked);if(event.target.checked){setHomeSlots(undefined);setBottomSlots(undefined)}}}/> Also use this preset’s suggested shortcuts and navigation</label>:null}<fieldset className={styles.widgetPicker}><legend>Choose your widgets</legend>{homeWidgetOrder.filter(id=>id!=="greeting"&&id!=="shortcuts"&&id in widgetLabels).map(id=>{const ids=widgets??selected?.visible??currentWidgets();return <label key={id}><input type="checkbox" checked={ids.includes(id)} onChange={e=>setWidgets(e.target.checked?[...ids,id]:ids.filter(x=>x!==id))}/>{widgetLabels[id]}</label>})}</fieldset><button type="button" className={styles.keepSlots} onClick={()=>{setFocus(null);setWidgets(undefined)}}>Keep existing widgets</button>
    </div>
    <p className={styles.setupAssurance}><PodscapeLineIcon name="lock"/> Your saved colonies, collected species and EXP are never replaced.</p>
   </div>:null}
   {step===0?<div className={styles.setup}>
    <fieldset className={styles.themeChoices}><legend>Choose your appearance</legend>
     <div className={styles.themeGrid}>
      <label className={styles.themeTile} data-selected={appearance==="keep"}>
       <input type="radio" name="podscape-starting-theme" checked={appearance==="keep"} onChange={()=>setAppearance("keep")}/>
       <span className={styles.keepThemeIcon}><PodscapeLineIcon name="check"/></span><strong>Keep current</strong><small>Keep your saved theme</small>
      </label>
      <label className={styles.themeTile} data-selected={appearance==="system"}>
       <input type="radio" name="podscape-starting-theme" checked={appearance==="system"} onChange={()=>setAppearance("system")}/>
       <span className={styles.keepThemeIcon}><PodscapeLineIcon name="creative"/></span><strong>System</strong><small>Match your device</small>
      </label>
      {THEMES.map(theme=><label key={theme.id} className={styles.themeTile} data-selected={appearance===theme.id}>
       <input type="radio" name="podscape-starting-theme" checked={appearance===theme.id} onChange={()=>setAppearance(theme.id)}/>
       <span className={styles.themeSwatch} aria-hidden="true" style={{background:theme.colors[0],borderColor:theme.colors[1]}}>
        <i style={{background:theme.colors[1]}}/><b style={{background:theme.colors[2]}}/>
       </span>
       <strong>{theme.title}</strong><small>{theme.description}</small>
      </label>)}
     </div>
    </fieldset>
   </div>:null}
   {step===5?<div className={styles.setup}><div className={styles.themeSummary} aria-live="polite">
     <span><PodscapeLineIcon name="grid"/></span>
     <div><strong>{selected?selected.title+" starter":"Current layout"} + {appearance==="keep"?"current appearance":appearance==="system"?"system appearance":THEMES.find(t=>t.id===appearance)?.title+" theme"}</strong>
      <small>Nothing changes until you tap Start exploring. You can change these settings again in your account.</small></div>
    </div>
    {skipped?<p className={styles.skipNote}>Skipping the tour keeps your choices available, but the tutorial achievement is awarded only after completing all steps.</p>:null}
    {notice?<p className={styles.skipNote} role="alert">{notice}</p>:null}
   </div>:null}
   </div>
   <div className={styles.tourFooter}>
   <div className={styles.progress} aria-label={`Step ${step+1} of ${steps.length}`}>
    {steps.map((_,i)=><span key={i} className={i<=step?styles.progressActive:undefined}/>)}
   </div>
   <div className={styles.tourActions}>
    {step>0&&!skipped?<button type="button" className={styles.back} onClick={()=>setStep(n=>n-1)}>Back</button>:null}
    {step===steps.length-1?<button type="button" className={styles.back} onClick={dismiss}>Not now</button>:null}
    <button className={styles.done} type="button" onClick={()=>step===steps.length-1?finish():setStep(n=>n+1)}>
     {step===steps.length-1?"Start exploring":"Next"}
    </button>
   </div>
   </div>
  </section>
 </div>;
}
