import Link from "next/link";
import type {ReactNode} from "react";
import {PortalShell} from "@/components/PortalShell";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import styles from "./account-dashboard.module.css";

type Section = "personal" | "preferences" | "security" | "shipping" | "privacy" | "notifications";
const headings: Record<Section,string> = {
  privacy:"Privacy & sharing",
  notifications:"Notifications",
  personal: "Personal information",
  preferences: "Preferences",
  security: "Account security",
  shipping: "Shipping address",
};

export default function AccountPortal({name,joined,owner,sections,view,query,verified,signout}:{
  name:string; joined:string; owner:boolean; sections:Record<Section,ReactNode>;
  view:Section | ""; query:string; verified:boolean; signout:ReactNode;
}) {
  const links = [
    {group:"Account details",icon:"community" as PodscapeIconName,label:headings.personal,href:"/account?view=personal",detail:"Username and email"},
    {group:"Your PodScape",icon:"creative" as PodscapeIconName,label:headings.preferences,href:"/account?view=preferences",detail:"Appearance, currency, units and app setup"},
    {group:"Account details",icon:"lock" as PodscapeIconName,label:headings.security,href:"/account?view=security",detail:"Password and email verification"},
    {group:"Account details",icon:"shop" as PodscapeIconName,label:headings.shipping,href:"/account?view=shipping",detail:"Private delivery address"},
    {group:"Your PodScape",icon:"note" as PodscapeIconName,label:headings.notifications,href:"/account?view=notifications",detail:"Inbox and push notifications"},
    {group:"Account details",icon:"lock" as PodscapeIconName,label:headings.privacy,href:"/account?view=privacy",detail:"Keeper profile, wishlist and leaderboard privacy"},
    {group:"Your PodScape",icon:"community" as PodscapeIconName,label:"My Keeper Profile",href:"/community/keepers/me",detail:"Preview your shared profile"},
    {group:"Your PodScape",icon:"trophy" as PodscapeIconName,label:"My Progress",href:"/account/progress",detail:"Species mastery and keeper level"},
    ...(owner ? [{group:"Administration",icon:"manager" as PodscapeIconName,label:"Owner Tools",href:"/account/owner-tools",detail:"Manage PodScape"}] : []),
  ].filter(item=>(item.label+" "+item.detail).toLowerCase().includes(query.toLowerCase()));
  return <main className={styles.settingsMenu}>
    {view && <Link className={styles.settingsBack} href="/account">← My Account</Link>}
    <PortalShell title={view ? headings[view] : "My Account"} icon="community"
      description={view ? undefined : name+" · Member since "+joined}
      shortcuts={null} search={view ? null : <form action="/account" role="search" data-portal-search-field>
        <PodscapeLineIcon name="search"/><input type="search" name="q" aria-label="Find a setting" placeholder="Find a setting…" defaultValue={query}/>
        <button type="submit" aria-label="Search settings"><PodscapeLineIcon name="arrow-right"/></button>
      </form>}/>
    {verified && <p className={styles.settingsNotice} role="status"><PodscapeLineIcon name="check"/> Email confirmed.</p>}
    {view ? sections[view] : <>

      <nav aria-label="Account settings">{["Account details","Your PodScape","Administration"].map(group=>{
        const rows=links.filter(item=>item.group===group);
        return rows.length ? <section key={group} className={styles.settingsGroup}><h2>{group}</h2>{rows.map(item=><Link key={item.href} href={item.href}>
        <span className={styles.settingsIcon}><PodscapeLineIcon name={item.icon}/></span><span><strong>{item.label}</strong><small>{item.detail}</small></span>
        <span className={styles.settingsChevron} aria-hidden="true"><PodscapeLineIcon name="arrow-right"/></span>
      </Link>)}</section> : null;})}</nav>
      {query && <p>{!links.length && "No matching settings. "}<Link href="/account">Show all settings</Link></p>}
      <div className={styles.settingsSignout}>{signout}</div>
    </>}
  </main>;
}
