import {PlatformShell} from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
import styles from "./menu-pins.module.css";
import {MenuPinnedDirectory} from "./MenuPinnedDirectory";
import {isAdminAuthenticated} from "@/lib/admin-auth";

export default async function MenuPage(){
 const isOwner=await isAdminAuthenticated();
 return <PlatformShell><main className={styles.page}>
  <div className="v2-container">
   <PortalShell title="Menu" icon="menu" search={null} shortcuts={null}/>
   <MenuPinnedDirectory isOwner={isOwner}/>
  </div>
 </main></PlatformShell>;
}
