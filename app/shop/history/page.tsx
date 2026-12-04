import Link from "next/link";
import {PlatformShell} from "@/components/PlatformShell";
import {PortalShell} from "@/components/PortalShell";
export default function ShopHistory(){return <PlatformShell><main className="v2-container"><PortalShell title="Purchase History" icon="note" description="Your completed orders will appear here once checkout is connected." search={null} shortcuts={null}/><section className="v2-shop-offline-note"><strong>Order history is not available yet</strong><p>Shopify checkout is not connected. PodScape cannot retrieve completed purchases at this time.</p><Link href="/shop">Return to Shop →</Link></section></main></PlatformShell>}
