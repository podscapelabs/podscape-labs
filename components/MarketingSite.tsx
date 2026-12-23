import {formatVendorLocation} from "@/lib/vendor-regions";
import {NotificationBell} from "./NotificationBell";
import Image from "next/image";
import {getPodBoundArtworkUrls} from "@/lib/podbound-cards";
import {getSpeciesPhotoGallery} from "@/lib/member-photo-gallery";
import Link from "next/link";
import { Header } from "./Header";
import { HomeGreeting } from "./HomeGreeting";
import { HomeSearch } from "./HomeSearch";
import { PodscapeLineIcon } from "./PodscapeLineIcon";
import { CustomizableHomeShortcuts } from "./CustomizableHomeShortcuts";
import { SpotlightCarousel } from "./SpotlightCarousel";
import { HomeWidgets, type HomeColony, type HomeProgress, type HomeCollectionSummary } from "./HomeWidgets";
import type { RecentGroup } from "./RecentCategoryCards";
import {getPublishedUpdates} from "@/lib/podscape-updates";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import type { PinOption } from "./home-pins";
import { ARCADE_GAMES } from "@/lib/fun-zone-arcade";
import { InstallPodscape } from "./InstallPodscape";
import { ShortcutWelcomeTip } from "./ShortcutWelcomeTip";
import { getSpeciesRecords } from "@/lib/species-store";
import { getProductRecords } from "@/lib/product-store";
import {withProductReferenceImages} from "@/lib/product-reference-images";
import {compareProductPublication,formatProductPrice,productAvailabilityLabel} from "@/data/products";
import { getGuideRecords } from "@/lib/guide-store";
import { isSpeciesRecordActive, speciesDisplayName } from "@/data/species";
import { customerSupabase } from "@/lib/customer-auth/server";
import { getHomepageSpotlights } from "@/lib/podscape-spotlights";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import styles from "./PodscapeHome.module.css";

type Tile={title:string;label:string;description:string;href:string;image?:string|null;alt?:string};
function TileCard({item}:{item:Tile}){if(item.label==="MEMO")return <article className={styles.tile}><div className={styles.tileCopy}><small>PodScape memo</small><strong>{item.title}</strong><p>{item.description}</p></div></article>;return <Link href={item.href} className={styles.tile} data-spotlight-photo={(item.label==="SPECIES"||item.label==="FIELD GUIDE"||item.label==="VENDOR")&&item.image?"true":undefined}><div className={styles.tileVisual}>{item.image?<Image src={item.image} alt={item.alt||item.title} fill unoptimized={item.label==="VENDOR"||item.image.includes("/storage/v1/object/sign/")} sizes="(max-width: 720px) 40vw, 400px"/>:<span className={styles.tilePlaceholder}><PodscapeLineIcon name={item.label==="VENDOR"?"vendor":item.label==="GUIDE"||item.label==="FIELD GUIDE"?"book":item.label==="SHOP"?"shop":"podbound"}/></span>}<span className={styles.tileTag}>{item.label}</span></div><div className={styles.tileCopy}><strong>{item.title}</strong><small>{item.description}</small><span className={styles.tileArrow} aria-hidden="true">→</span></div></Link>}
async function loadHomeMember(){
 const db=await customerSupabase();
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 if(!user||!db)return null;
  const [profileResult,progressResult,ownedResult,collectionResult,wishlistResult,unreadResult]=await Promise.all([
    db.from("customer_profiles").select("display_name").eq("id",user.id).maybeSingle(),
    db.from("member_progress").select("total_exp").eq("user_id",user.id).maybeSingle(),
    db.from("keeper_enclosures").select("id,name,species_id,quantity").eq("user_id",user.id).eq("is_archived",false).order("updated_at",{ascending:false}),
    db.from("member_species_collection").select("species_id").eq("user_id",user.id),
    db.from("member_species_wishlist").select("species_id").eq("user_id",user.id),
    db.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null)
  ]);

 return {user,profile:profileResult.data,progressResult,ownedResult,collectionResult,wishlistResult,unreadResult};
}
export async function MarketingSite(){
 const admin=getSupabaseAdmin();
 const [records,rawProducts,guides,spotlights,isOwner,member,announcements,vendorResult,cardResult]=await Promise.all([getSpeciesRecords(),getProductRecords(),getGuideRecords(),getHomepageSpotlights(),isAdminAuthenticated(),loadHomeMember(),getPublishedUpdates(),admin?admin.from("vendor_profiles").select("id,business_name,tagline,reviewed_at,location_label,country_code,logo_path").eq("status","approved").order("reviewed_at",{ascending:false}).limit(20):Promise.resolve({data:null,error:null}),admin?admin.from("podbound_cards").select("id,title,summary,category,updated_at,core_art_path").eq("status","published").order("updated_at",{ascending:false}).limit(12):Promise.resolve({data:null,error:null})]);
 const products=withProductReferenceImages(rawProducts,records);
 const recordsById=new Map(records.map(record=>[record.id,record]));
 const species=records.filter(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)&&r.image).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
 const user=member?.user;
 const profile=member?.profile;
 const name=(profile?.display_name||user?.user_metadata?.display_name||user?.user_metadata?.full_name||"").trim().split(/\s+/)[0]||undefined;
 let unreadCount=0;
 let colony:HomeColony=null;
 let ownedPins:PinOption[]=[];
 let progress:HomeProgress=null;
 let collectionSummary:HomeCollectionSummary=null;
 let careBinIds:string[]|null=null;
 if(member){
  const {progressResult,ownedResult,collectionResult,wishlistResult,unreadResult}=member;
  unreadCount=unreadResult.count||0;
  if(!ownedResult.error)careBinIds=(ownedResult.data||[]).map(entry=>entry.id);
  if(!ownedResult.error&&!collectionResult.error&&!wishlistResult.error){
    const collected=new Set((collectionResult.data||[]).map(entry=>entry.species_id));
    const wished=new Set((wishlistResult.data||[]).map(entry=>entry.species_id).filter(id=>!collected.has(id)));
    collectionSummary={bins:(ownedResult.data||[]).length,population:(ownedResult.data||[]).reduce((sum,entry)=>sum+(Number(entry.quantity)||0),0),species:collected.size,wishlist:wished.size};
  }
  if(ownedResult.data?.length){
    const entry=ownedResult.data[0];
    const matched=recordsById.get(entry.species_id);
    colony={id:entry.id,name:entry.name,quantity:entry.quantity||0,speciesName:matched?speciesDisplayName(matched):"Your colony"};
  }
  ownedPins=(ownedResult.data||[]).map(entry=>{
    const matched=recordsById.get(entry.species_id);
    return {kind:"colony" as const,id:entry.id,title:entry.name,description:(matched?speciesDisplayName(matched):"Colony")+" · "+(entry.quantity||0)+" recorded",href:"/keeper/"+entry.id};
  });
  if(progressResult.data){
    const exp=Math.max(0,Number(progressResult.data.total_exp||0));
    progress={level:Math.floor(Math.sqrt(exp/100))+1,exp};
  }
 }

 const pinOptions:PinOption[]=[
  ...records.filter(record=>isSpeciesRecordActive(record)&&record.kind==="species"&&record.status==="published").map(record=>({kind:"species" as const,id:record.slug,title:speciesDisplayName(record),description:record.summary||"Discover this species",href:"/ledger/"+record.slug})),
  ...ownedPins,
  ...ARCADE_GAMES.map(game=>({kind:"game" as const,id:game.key,title:game.title,description:game.description,href:game.href}))
 ];
 const indexRecord=records.find(r=>spotlights.some(item=>item.href==="/ledger/"+r.slug)&&r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)&&r.organismGroup!=="springtail")||records.find(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r)&&r.organismGroup!=="springtail"&&r.identityStatus!=="unassigned"&&r.about?.trim());
 const [featured,artworkUrls]=await Promise.all([Promise.all(spotlights.map(async item=>{const record=item.label==="SPECIES"?records.find(r=>"/ledger/"+r.slug===item.href):undefined;const approved=record&&!item.image? (await getSpeciesPhotoGallery(record.id)).find(photo=>photo.status==="approved"):undefined;return {...item,image:item.image||approved?.url||null,alt:item.alt||(approved?item.title+" — Photo: "+approved.credit:undefined)}})),getPodBoundArtworkUrls((cardResult.data||[]).map(card=>card.core_art_path))]);
 // Automatic catalogue activity stays separate from manually curated platform announcements.
 // All updates must be published before they are eligible for the Home feed.

 type Entry={category:RecentGroup["category"];title:string;description:string;href:string;updatedAt:string;details?:string[];image?:string|null};
 const recentEntries:Entry[]=[
  ...records.filter(r=>r.kind==="species"&&r.status==="published"&&isSpeciesRecordActive(r))
   .map(r=>({category:"leaf_ledger" as const,title:speciesDisplayName(r),description:r.summary||"Explore this species in the Index.",href:"/ledger/"+r.slug,updatedAt:r.updatedAt,image:r.image})),
  ...guides.filter(g=>!g.archivedAt&&g.status==="published")
   .map(g=>({category:"field_guide" as const,title:g.title,description:g.summary||"Read this PodScape Field Guide article.",href:"/field-guide/"+g.slug,image:g.coverPermission?g.coverImage:undefined,updatedAt:g.updatedAt})),
  ...products.filter(p=>!p.archivedAt&&p.status==="published")
   .map(p=>({category:"shop_vendors" as const,title:p.title,description:p.summary||"See this product in the Shop.",href:"/shop/"+p.slug,updatedAt:p.updatedAt,image:p.image})),
  ...(vendorResult.data||[]).filter(v=>v.reviewed_at).map(v=>({
   category:"shop_vendors" as const,title:v.business_name+" joined the directory",
   description:v.tagline||"Meet this independent vendor in the PodScape directory.",
   href:"/shop/vendors",updatedAt:v.reviewed_at as string
  })),
  ...announcements.filter(a=>a.published_at).map(a=>({
   category:a.category,title:a.title,description:a.summary,details:Array.isArray(a.details)?a.details:[],href:a.href,updatedAt:a.published_at!
  }))
 ];
 const categories:RecentGroup["category"][]=["leaf_ledger","whats_improved","new_features","field_guide","shop_vendors","fun_podbound"];
 const recentGroups:RecentGroup[]=categories.flatMap(category=>{
  const seen=new Set<string>();
  const items=recentEntries.filter(item=>item.category===category&&Number.isFinite(Date.parse(item.updatedAt)))
   .sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)||a.title.localeCompare(b.title))
   .filter(item=>{const key=item.title+"|"+item.href;if(seen.has(key))return false;seen.add(key);return true;});
  if(!items.length)return [];
  const newestAt=items[0].updatedAt;
  // Batch related edits within 48 hours without letting any category take more than one card.
  const batch=items.filter(item=>Date.parse(newestAt)-Date.parse(item.updatedAt)<=48*60*60*1000).slice(0,12);
  return [{category,newestAt,items:batch.map(({title,description,href,details,image})=>({title,description,href,image,...(details!==undefined?{details}:{})}))}];
 }).sort((a,b)=>Date.parse(b.newestAt)-Date.parse(a.newestAt));
 const podboundNews=[...(cardResult.data||[]).map(card=>({title:card.title,description:card.summary||"Explore the latest published card details.",href:"/podbound/cards/"+card.id,label:"Card catalogue",updatedAt:card.updated_at,image:artworkUrls.get(card.core_art_path||"")||null,imageFit:"cover" as const})),...announcements.filter(a=>a.published_at&&(a.href==="/podbound"||a.href.startsWith("/podbound/")||a.href.startsWith("/podbound?"))).map(a=>({title:a.title,description:a.summary,href:a.href,label:"Studio update",updatedAt:a.published_at!}))].filter(item=>Number.isFinite(Date.parse(item.updatedAt))).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)).slice(0,12);
 const latestCommunity=recentEntries.filter(entry=>entry.href.startsWith("/community")&&entry.details!==undefined&&Number.isFinite(Date.parse(entry.updatedAt))).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt))[0]||null;
 return <div className={styles.site}><a className="skip-link" href="#platform-main">Skip to content</a><Header/><main id="platform-main" className={styles.main}>
 <HomeWidgets indexSpecies={indexRecord?{name:speciesDisplayName(indexRecord),about:indexRecord.about||indexRecord.summary,slug:indexRecord.slug}:undefined} podboundNews={podboundNews} shopProducts={products.filter(p=>p.status==="published"&&!p.archivedAt).sort(compareProductPublication).slice(0,8).map(p=>({title:p.title,description:p.category,href:"/shop/"+p.slug,image:p.image,label:formatProductPrice(p),meta:productAvailabilityLabel(p.availability),priceAmount:(p.variants?.some(v=>v.isActive)?Math.min(...p.variants.filter(v=>v.isActive).map(v=>v.priceCents)):p.priceCents)/100,priceCurrency:p.currency,priceFrom:new Set(p.variants?.filter(v=>v.isActive).map(v=>v.priceCents)||[]).size>1}))} newestVendors={(vendorResult.data||[]).filter(v=>v.reviewed_at).map(v=>({title:v.business_name,description:v.tagline||"Approved vendor",href:"/shop/vendors",image:v.logo_path&&admin?admin.storage.from("vendor-logos").getPublicUrl(v.logo_path).data.publicUrl:null,imageFit:"contain" as const,label:formatVendorLocation(v.location_label,v.country_code)}))} recentGroups={recentGroups} colony={colony} progress={progress} collectionSummary={collectionSummary} careBinIds={careBinIds} latestCommunity={latestCommunity?{title:latestCommunity.title,description:latestCommunity.description,href:latestCommunity.href}:null} pinOptions={pinOptions} userId={user?.id||null}
  greeting={<div style={{display:"flex",alignItems:"flex-start",gap:8,width:"100%"}}><Link style={{flex:1,minWidth:0}} href="/account"><HomeGreeting name={name}/></Link>{user&&<NotificationBell count={unreadCount}/>}</div>} search={<HomeSearch/>}
  shortcuts={<CustomizableHomeShortcuts isOwner={isOwner} userId={user?.id||null} unreadCount={unreadCount}/>}
  spotlight={featured.length ? <SpotlightCarousel>{featured.map(item=><TileCard item={item} key={item.href}/>)}</SpotlightCarousel> : null}
 />
 <ShortcutWelcomeTip userId={user?.id||null} isOwner={isOwner}/><InstallPodscape/>
 </main></div>;
}
