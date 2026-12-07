import {getProductRecords} from "@/lib/product-store";
import {isProductActive} from "@/data/products";
import {PlatformShell} from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
import {PreviewCart} from "@/components/ShopPreviewCart";
import {customerSupabase} from "@/lib/customer-auth/server";
export const dynamic="force-dynamic";
export default async function CartPage(){const [db,raw]=await Promise.all([customerSupabase(),getProductRecords()]);const products=raw.filter(isProductActive).filter(p=>p.status==="published");const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};return <PlatformShell><main className="v2-container"><PortalShell title="Cart" icon="shop" description="Keep track of products you are interested in." search={null} shortcuts={null}/><PreviewCart scope={user?.id||"guest"} products={products.map(({slug,priceCents,currency,availability,variants})=>({slug,priceCents,currency,availability,variants}))}/></main></PlatformShell>}
