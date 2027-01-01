import {formatVendorLocation} from "@/lib/vendor-regions";
import {PortalInlinePanel} from "@/components/PortalInlinePanel";
import {RotatingUpdateWidget} from "@/components/RotatingUpdateWidget";
import {OnSaleWidget} from "@/components/OnSaleWidget";
import {PreferredPrice} from "@/components/PreferredPrice";
/* eslint-disable @next/next/no-img-element */
import {VendorDirectoryPanel} from "./vendors/VendorDirectoryPanel";
import {PreviewCart} from "@/components/ShopPreviewCart";
import type {Metadata} from "next";
import type {ReactNode} from "react";
import Link from "next/link";
import {ProductQuickView} from "@/components/ProductQuickView";
import {PlatformShell} from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
import {PortalShortcutDock} from "@/components/PortalShortcutDock";
import {PodscapeLineIcon,type PodscapeIconName} from "@/components/PodscapeLineIcon";
import {shopWidgetNames} from "@/components/workspace-widget-labels";
import {compareProductPublication,formatProductPrice,isProductActive,productCategories,productAvailabilityLabel,type ProductRecord,type ProductAvailability} from "@/data/products";
import {MysteryPackWidget,type MysteryCandidate} from "@/components/MysteryPackWidget";
import {getSpeciesRecords} from "@/lib/species-store";
import {speciesOrganismGroup,isSpeciesRecordActive} from "@/data/species";
import {getMemberCollectionState} from "@/lib/member-collection";
import {withProductReferenceImages} from "@/lib/product-reference-images";
import {getProductRecords} from "@/lib/product-store";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {ShopWorkspace,type ShopWidgetId} from "./ShopWorkspace";
import {CategoryBrowseWidget} from "@/components/InteractiveWidgets";
import {WidgetMetric,WidgetBulletin,type WidgetSize} from "@/components/WidgetGrid";
import styles from "./shop-home.module.css";

export const metadata:Metadata={title:"Shop | PodScape Labs",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
const categoryIcons:PodscapeIconName[]=["leaf","shop","book","jar","creative","podbound","grid"];
const availabilityOptions:{id:ProductAvailability;label:string}[]=[{id:"in-stock",label:"In stock"},{id:"coming-soon",label:"Coming soon"},{id:"sold-out",label:"Sold out"}];
function ShopProductCard({product,scope}:{product:ProductRecord;scope:string}){
 const activePrices=product.variants?.filter(v=>v.isActive).map(v=>v.priceCents)||[];
 const amount=(activePrices.length?Math.min(...activePrices):product.priceCents)/100;
 const from=new Set(activePrices).size>1;
 return <ProductQuickView priceAmount={amount} priceCurrency={product.currency} priceFrom={from} slug={product.slug} title={product.title} summary={product.summary||""} price={formatProductPrice(product)} availability={productAvailabilityLabel(product.availability)} image={product.image} alt={product.imageAlt||product.title} variants={(product.variants||[]).filter(v=>v.isActive).map(v=>({id:v.id,title:v.title}))} available={product.availability==="in-stock"} scope={scope} className={styles.product}>
  <div className={styles.photo}>{product.image?<img src={product.image} alt={product.imageAlt||product.title} loading="eager" style={{objectPosition:`${product.imagePositionX}% ${product.imagePositionY}%`,transform:`scale(${product.imageZoom})`}}/>:<span>Photo pending</span>}</div>
  <div className={styles.productBody}><small>{product.category}</small><strong>{product.title}</strong><b><PreferredPrice scope={scope} amount={amount} currency={product.currency} original={formatProductPrice(product)} from={from}/></b><small>{productAvailabilityLabel(product.availability)}</small></div>
 </ProductQuickView>
}
function ProductGrid({products,scope,empty="No published products yet."}:{products:ProductRecord[];scope:string;empty?:string}){
 return products.length?<div className={styles.products} data-product-count={products.length}>{products.map(product=><ShopProductCard key={product.id} product={product} scope={scope}/>)}</div>:<p className={styles.widgetEmpty}>{empty}</p>
}
function ShopPanel({title,action,children}:{title:string;action?:ReactNode;children:ReactNode}){
 return <section className={styles.shopPanel} aria-label={title}><div className={styles.panelTitle}><h2>{title}</h2>{action}</div>{children}</section>
}
async function vendorPreview(){
 const db=getSupabaseAdmin();if(!db)return null;
 try{
  const {data,error,count}=await db.from("vendor_profiles").select("id,business_name,location_label,country_code,logo_path",{count:"exact"}).eq("status","approved").order("business_name",{ascending:true}).limit(3);
  if(error||!data||count===null)return null;
  return {count,rows:data.map(v=>({...v,image:v.logo_path?db.storage.from("vendor-logos").getPublicUrl(v.logo_path).data.publicUrl:undefined}))};
 }catch{return null}
}
function param(value:unknown){return typeof value==="string"?value:""}
export default async function ShopPage({searchParams}:{searchParams:Promise<{view?:string;category?:string;q?:string;availability?:string;maxPrice?:string}>}){
 const params=await searchParams;
 const requested=param(params.category);
 const query=param(params.q).trim().slice(0,100);
 const category=productCategories.find(item=>item===requested)||"";
 const availability=availabilityOptions.find(item=>item.id===param(params.availability))?.id||"";
 const view=["products","categories","featured","recent","vendors","cart","history","sale","mystery"].includes(param(params.view))?param(params.view):"";
 const maxPrice=[10,25,50,100,250].includes(Number(params.maxPrice))?Number(params.maxPrice):null;
 const browsing=!!(view||query||category||availability||maxPrice);
 const [raw,db,vendors,speciesRecords,collection]=await Promise.all([getProductRecords(),customerSupabase(),browsing?Promise.resolve(null):vendorPreview(),getSpeciesRecords().catch(()=>[]),browsing?Promise.resolve(null):getMemberCollectionState().catch(()=>null)]);
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 const products=withProductReferenceImages(raw.filter(isProductActive).filter(product=>product.status==="published"),speciesRecords);
 const priceOf=(p:ProductRecord)=>{const prices=p.variants?.filter(v=>v.isActive).map(v=>v.priceCents)||[];return prices.length?Math.min(...prices):p.priceCents};
 const speciesById=new Map(speciesRecords.filter(s=>s.kind==="species"&&s.status==="published"&&isSpeciesRecordActive(s)).map(s=>[s.id,s]));
 const mysteryProducts:MysteryCandidate[]=products.flatMap(p=>{const species=p.speciesRecordId?speciesById.get(p.speciesRecordId):undefined;if(!species||p.availability!=="in-stock"||p.category!=="Isopods & Springtails")return [];const base={slug:p.slug,title:p.title,group:speciesOrganismGroup(species),speciesId:species.id};if(p.variants?.length)return p.variants.filter(v=>v.isActive&&v.inventoryTracked&&v.inventoryQuantity>0&&v.priceCents>0&&p.variants!.filter(x=>x.isActive&&x.title===v.title).length===1).map(v=>({...base,variant:v.title,priceCents:v.priceCents}));return (p.stockQuantity??0)>0&&p.priceCents>0?[{...base,variant:"",priceCents:p.priceCents}]:[]});
 const ownedIds=collection?.ids||[];
 const featured=products.filter(product=>product.featured);
 const recent=[...products].sort(compareProductPublication);
 const categoryCounts=new Map(productCategories.map(item=>[item,products.filter(product=>product.category===item).length]));
 const visible=(view==="featured"?featured:view==="recent"?recent:products).filter(product=>(maxPrice===null||priceOf(product)<=maxPrice*100)&&(!category||product.category===category)&&(!availability||product.availability===availability)&&(!query||[product.title,product.category,product.summary,product.description,...product.tags].some(value=>typeof value==="string"&&value.toLocaleLowerCase().includes(query.toLocaleLowerCase()))));
 const href=(options:Record<string,string>)=>"/shop?"+new URLSearchParams(options).toString();
 const categoryGrid=<nav className={styles.categories} aria-label="Shop categories">{productCategories.map((item,index)=><Link key={item} className={styles.category} href={href({view:"categories",category:item})} aria-current={category===item?"page":undefined}><span aria-hidden="true"><PodscapeLineIcon name={categoryIcons[index]}/></span><strong>{item}</strong><small>{categoryCounts.get(item)||0} products</small></Link>)}</nav>;
 const purchaseHistory=<WidgetMetric title="Purchase History" icon="note" metrics={[{label:"Order history",value:"Not connected"}]} href="/shop?view=history" action="History"/>;
 const fullWidgets:Record<ShopWidgetId,ReactNode>={
  sale:<OnSaleWidget products={products} scope={user?.id||"guest"} size="large"/>,
  history:purchaseHistory,
  budget:<MysteryPackWidget scope={user?.id||"guest"} products={mysteryProducts} ownedIds={ownedIds} size="large"/>,
  featured:<ShopPanel title={shopWidgetNames.featured} action={<Link href="/shop?view=featured">View all →</Link>}><ProductGrid scope={user?.id||"guest"} products={featured.slice(0,4)} empty="Featured products will appear as they are published."/></ShopPanel>,
  categories:<ShopPanel title={shopWidgetNames.categories}>{categoryGrid}</ShopPanel>,
  recent:<ShopPanel title={shopWidgetNames.recent} action={<Link href="/shop?view=recent">View all →</Link>}><ProductGrid scope={user?.id||"guest"} products={recent.slice(0,4)} empty="No published products yet."/></ShopPanel>,
  availability:<ShopPanel title={shopWidgetNames.availability}><div className={styles.availabilityGrid}>{availabilityOptions.map(option=><Link key={option.id} href={href({view:"products",availability:option.id})}><strong>{products.filter(product=>product.availability===option.id).length}</strong><small>{option.label}</small></Link>)}</div><p className={styles.widgetNote}>Listing status only. Checkout is not available yet.</p></ShopPanel>,
  vendors:<ShopPanel title={shopWidgetNames.vendors} action={<Link href="/shop?view=vendors">Directory →</Link>}>{vendors?<><p className={styles.widgetNote}>{vendors.count} approved {vendors.count===1?"vendor":"vendors"} in the directory.</p>{vendors.rows.length?<div className={styles.vendorRows}>{vendors.rows.map(vendor=><Link href="/shop?view=vendors" key={vendor.id}><span style={{width:44,height:44,flexShrink:0,display:"grid",placeItems:"center",overflow:"hidden",borderRadius:8}}>{vendor.image?<img src={vendor.image} alt="" width={44} height={44} style={{objectFit:"contain"}}/>:<PodscapeLineIcon name="vendor"/>}</span><span><strong>{vendor.business_name}</strong>{vendor.location_label?<small>{vendor.location_label}</small>:null}</span><PodscapeLineIcon name="arrow-right"/></Link>)}</div>:<p className={styles.widgetEmpty}>Approved vendors will appear here.</p>}</>:<p className={styles.widgetEmpty}>Vendor highlights are temporarily unavailable.</p>}<Link className={styles.panelLink} href="/shop/vendors/apply">List your business →</Link></ShopPanel>
 };
 const widgets:Record<ShopWidgetId,Record<WidgetSize,ReactNode>>={
  sale:{large:fullWidgets.sale,medium:<OnSaleWidget products={products} scope={user?.id||"guest"} size="medium"/>,small:<OnSaleWidget products={products} scope={user?.id||"guest"} size="small"/>},
  history:{small:purchaseHistory,medium:purchaseHistory,large:purchaseHistory},
  budget:{large:fullWidgets.budget,medium:<MysteryPackWidget scope={user?.id||"guest"} products={mysteryProducts} ownedIds={ownedIds} size="medium"/>,small:<MysteryPackWidget scope={user?.id||"guest"} products={mysteryProducts} ownedIds={ownedIds} size="small"/>},
  featured:{large:fullWidgets.featured,small:<WidgetMetric title="Featured Products" icon="creative" metrics={[{label:"Featured listings",value:featured.length}]} href="/shop?view=featured" action="Browse"/>,medium:<RotatingUpdateWidget title="Featured Products" icon="creative" items={featured.slice(0,8).map(p=>({title:p.title,description:p.category,href:"/shop/"+p.slug,image:p.image,label:formatProductPrice(p),meta:productAvailabilityLabel(p.availability)}))} href="/shop?view=featured" empty="Browse featured products"/>},
  recent:{large:fullWidgets.recent,small:<WidgetBulletin title="Recently Added" icon="news" headline={recent[0]?.title||"No published products"} label={recent[0]?formatProductPrice(recent[0]):undefined} href="/shop?view=recent" action="Browse"/>,medium:<RotatingUpdateWidget title="Recently Added" icon="news" items={recent.slice(0,8).map(p=>({title:p.title,description:p.category,href:"/shop/"+p.slug,image:p.image,label:formatProductPrice(p),meta:productAvailabilityLabel(p.availability)}))} href="/shop?view=recent" empty="No published products"/>},
  categories:{large:fullWidgets.categories,small:<WidgetMetric title="Shop Categories" icon="grid" metrics={[{label:"Categories",value:productCategories.length}]} href="/shop?view=categories" action="Browse"/>,medium:<CategoryBrowseWidget size="medium" categories={productCategories.map(name=>({name,count:categoryCounts.get(name)||0,href:href({view:"categories",category:name})}))}/>},
  availability:{large:fullWidgets.availability,small:<WidgetMetric title="Availability" icon="shop" metrics={[{label:"In stock listings",value:products.filter(p=>p.availability==="in-stock").length}]} href="/shop?view=products&availability=in-stock" action="Browse"/>,medium:<WidgetMetric title="Availability" icon="shop" metrics={availabilityOptions.map(option=>({label:option.label,value:products.filter(p=>p.availability===option.id).length}))} href="/shop?view=products" action="Catalogue" note="Checkout not yet available."/>},
  vendors:{large:fullWidgets.vendors,small:<WidgetBulletin title="Vendor Discovery" icon="vendor" headline={vendors?.rows[0]?.business_name||"Explore vendors"} label={vendors?.rows[0]?formatVendorLocation(vendors.rows[0].location_label,vendors.rows[0].country_code):undefined} href="/shop?view=vendors" action="Directory"/>,medium:<RotatingUpdateWidget title="Vendor Discovery" icon="vendor" items={(vendors?.rows||[]).map(v=>({title:v.business_name,description:"",label:formatVendorLocation(v.location_label,v.country_code),image:v.image,imageFit:"contain" as const,href:"/shop?view=vendors"}))} href="/shop?view=vendors" empty="Explore the vendor directory"/>}
 };
 const search=<form id="shop-search" data-portal-search-field className={styles.search} action="/shop" method="get" role="search" aria-label="Search Shop products"><PodscapeLineIcon name="search"/><input type="hidden" name="view" value="products"/><input name="q" type="search" aria-label="Search Shop products" placeholder="Search products…" defaultValue={query} maxLength={100} autoComplete="off"/><button type="submit" aria-label="Search products"><PodscapeLineIcon name="arrow-right"/></button></form>;
 return <PlatformShell><main className={styles.page}><div className={styles.wrap}>
 <PortalShell title="Shop" icon="shop" description="Curated goods, supplies and creative finds." search={search} shortcuts={<PortalShortcutDock portal="shop" scope={user?.id||"guest"} label="Shop shortcuts" defaults={["products","categories","vendors","recent","cart"]} features={[
 {id:"products",label:"Products",icon:"shop",href:"/shop?view=products"},
 {id:"categories",label:"Categories",icon:"grid",href:"/shop?view=categories"},
 {id:"featured",label:"Featured",icon:"creative",href:"/shop?view=featured"},
 {id:"vendors",label:"Vendors",icon:"vendor",href:"/shop?view=vendors"},
 {id:"recent",label:"Recent products",icon:"news",href:"/shop?view=recent"},
 {id:"history",label:"History",icon:"note",href:"/shop?view=history"},
 {id:"cart",label:"Cart",icon:"shop",href:"/shop?view=cart"},
 {id:"apply",label:"Vendor Application",icon:"vendor",href:"/shop/vendors/apply"},
 {id:"availability",label:"In stock",icon:"shop",href:"/shop?view=products&availability=in-stock"},
 {id:"dashboard",label:"Shop dashboard",icon:"home",href:"/shop"},
 {id:"podbound",label:"PodBound",icon:"podbound",href:"/podbound"},
 {id:"ledger",label:"Index",icon:"leaf",href:"/ledger"},
 {id:"guides",label:"Care Guides",icon:"book",href:"/field-guide"}
 ]}/>}/>
 <p className={styles.previewNotice}>Browse published listings · Checkout not yet available</p>
 {browsing?<div className={styles.shopBrowse}>
 {view==="mystery"?<PortalInlinePanel title="Mystery Pack" closeHref="/shop">{<MysteryPackWidget scope={user?.id||"guest"} products={mysteryProducts} ownedIds={ownedIds} size="inline"/>}</PortalInlinePanel>:view==="sale"?<PortalInlinePanel title="Active offers" closeHref="/shop"><OnSaleWidget products={products} scope={user?.id||"guest"} size="all"/></PortalInlinePanel>:view==="vendors"?<PortalInlinePanel title="Vendors" closeHref="/shop"><VendorDirectoryPanel/></PortalInlinePanel>:view==="cart"?<PortalInlinePanel title="Cart" closeHref="/shop"><PreviewCart scope={user?.id||"guest"} products={products.map(({slug,priceCents,currency,availability,variants})=>({slug,priceCents,currency,availability,variants}))}/></PortalInlinePanel>:view==="history"?<PortalInlinePanel title="Purchase History" closeHref="/shop"><section className="v2-shop-offline-note"><strong>Order history is not available yet</strong><p>Shopify checkout is not connected. PodScape cannot retrieve completed purchases at this time.</p></section></PortalInlinePanel>:view==="categories"&&!query&&!category&&!availability?<PortalInlinePanel title="Shop Categories" closeHref="/shop">{categoryGrid}</PortalInlinePanel>:<PortalInlinePanel title={query?`Results for “${query}”`:category||availabilityOptions.find(item=>item.id===availability)?.label||(view==="featured"?"Featured Products":view==="recent"?"Recently Added Products":"All Products")} closeHref="/shop" actions={view==="categories"?<Link href="/shop?view=categories">Back to categories</Link>:query||category||availability||maxPrice?<Link href="/shop?view=products">Clear filters</Link>:undefined}>
 <form action="/shop" method="get" className={styles.browseFilters} aria-label="Filter catalogue"><input type="hidden" name="view" value={view==="featured"||view==="recent"||view==="categories"?view:"products"}/>{query?<input type="hidden" name="q" value={query}/>:null}{maxPrice?<input type="hidden" name="maxPrice" value={maxPrice}/>:null}<label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{productCategories.map(item=><option key={item}>{item}</option>)}</select></label><label>Availability<select name="availability" defaultValue={availability}><option value="">All statuses</option>{availabilityOptions.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><button data-ps-action="primary" type="submit">Apply</button></form>
 <p className={styles.widgetNote} role="status">{maxPrice?"Up to C$"+maxPrice+" · ":""}{visible.length} matching {visible.length===1?"product":"products"}</p><ProductGrid scope={user?.id||"guest"} products={visible} empty="No products match this view. Try clearing your filters."/>
 </PortalInlinePanel>}
 </div>:<ShopWorkspace scope={user?.id||"guest"} widgets={widgets} inlineBudget={<MysteryPackWidget scope={user?.id||"guest"} products={mysteryProducts} ownedIds={ownedIds} size="inline"/>}/>}
 </div></main></PlatformShell>
}
