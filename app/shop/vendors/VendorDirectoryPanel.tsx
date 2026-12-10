import Link from "next/link";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {VendorDirectoryBrowser,type PublicVendor} from "./VendorDirectoryBrowser";
import styles from "./vendors.module.css";
export async function VendorDirectoryPanel(){
 const db=getSupabaseAdmin();
 const {data,error}=db?await db.from("vendor_profiles").select(
  "id,business_name,tagline,description,location_label,website_url,instagram_url,facebook_url,logo_path,country_code,shipping_mode,shipping_countries,shipping_notes,live_animal_shipping"
 ).eq("status","approved").order("business_name",{ascending:true}).limit(1000):{data:null,error:null};
 const vendors:PublicVendor[]=(data||[]).map(v=>({
  id:v.id,business_name:v.business_name,tagline:v.tagline,description:v.description,
  location_label:v.location_label,website_url:v.website_url,instagram_url:v.instagram_url,
  facebook_url:v.facebook_url,logo_url:v.logo_path&&db?db.storage.from("vendor-logos").getPublicUrl(v.logo_path).data.publicUrl:null,
  country_code:v.country_code||"",shipping_mode:v.shipping_mode||"not_specified",
  shipping_countries:Array.isArray(v.shipping_countries)?v.shipping_countries:[],
  shipping_notes:v.shipping_notes||"",live_animal_shipping:v.live_animal_shipping||"ask"
 }));
 return <section aria-label="Vendor directory">
  <header><h2>Vendor directory</h2>
   <p>Find independent businesses by location and shipping coverage.</p>
   <Link className={styles.vendorApply} href="/shop/vendors/apply"><PodscapeLineIcon name="vendor"/>List as a Vendor<PodscapeLineIcon name="arrow-right"/></Link>
  </header>
  {(!db||error)?<p className={styles.error}>Vendor listings are temporarily unavailable.</p>:
   <VendorDirectoryBrowser vendors={vendors}/>}
 </section>;
}
