import {PlatformShell} from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
import {PreviewCart} from "@/components/ShopPreviewCart";
import {customerSupabase} from "@/lib/customer-auth/server";
export const dynamic="force-dynamic";
export default async function CartPage(){const db=await customerSupabase();const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};return <PlatformShell><main className="v2-container"><PortalShell title="Cart" icon="shop" description="Keep track of products you are interested in." search={null} shortcuts={null}/><PreviewCart scope={user?.id||"guest"}/></main></PlatformShell>}
