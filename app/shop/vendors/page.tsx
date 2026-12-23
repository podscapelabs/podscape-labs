import type {Metadata} from "next";
import {PlatformShell} from "@/components/PlatformShell";
import {VendorDirectoryPanel} from "./VendorDirectoryPanel";
import styles from "./vendors.module.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Global Vendor Directory | PodScape",robots:{index:false,follow:false}};
export default async function VendorsPage(){
 return <PlatformShell><main className={styles.page}><div className={styles.wrap}><VendorDirectoryPanel/></div></main></PlatformShell>;
}
