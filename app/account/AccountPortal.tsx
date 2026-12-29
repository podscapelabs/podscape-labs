import Link from "next/link";
import type {ReactNode} from "react";
import styles from "./account-dashboard.module.css";

type Section = "personal" | "preferences" | "security" | "shipping";
const headings: Record<Section,string> = {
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
    {label:headings.personal,href:"/account?view=personal",detail:"Username and email"},
    {label:headings.preferences,href:"/account?view=preferences",detail:"Appearance, currency, units and notifications"},
    {label:headings.security,href:"/account?view=security",detail:"Password and email verification"},
    {label:headings.shipping,href:"/account?view=shipping",detail:"Private delivery address"},
    {label:"Inbox",href:"/account/notifications",detail:"Messages and alerts"},
    {label:"My Progress",href:"/account/progress",detail:"Achievements and keeper level"},
    ...(owner ? [{label:"Owner Tools",href:"/account/owner-tools",detail:"Manage PodScape"}] : []),
  ].filter(item=>(item.label+" "+item.detail).toLowerCase().includes(query.toLowerCase()));
  return <main className={styles.settingsMenu}>
    {view && <Link href="/account">← My Account</Link>}
    <h1>{view ? headings[view] : "My Account"}</h1>
    {verified && <p role="status">Email confirmed.</p>}
    {view ? sections[view] : <>
      <p>{name} · Member since {joined}</p>
      <nav aria-label="Account settings">{links.map(item=><Link key={item.href} href={item.href}>
        <span><strong>{item.label}</strong><small>{item.detail}</small></span>
        <span aria-hidden="true">›</span>
      </Link>)}</nav>
      {query && <p>{!links.length && "No matching settings. "}<Link href="/account">Show all settings</Link></p>}
      {signout}
    </>}
  </main>;
}
