import {Suspense} from "react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { GlobalMobileNav } from "./GlobalMobileNav";
import { FloatingFeedback } from "./FloatingFeedback";
import { OwnerThemeQuickSwitcher } from "./OwnerThemeQuickSwitcher";
import { PreferenceSyncBridge } from "./PreferenceSyncBridge";
import { customerSupabase } from "@/lib/customer-auth/server";

/** Privileged destinations must not be offered based on local browser state. */
export async function OwnerAwareMobileNav() {
  const [isOwner,auth] = await Promise.all([isAdminAuthenticated(),customerSupabase()]);
  const {data:{user}} = auth ? await auth.auth.getUser() : {data:{user:null}};

  return <><PreferenceSyncBridge key={user?.id||"guest"} userId={user?.email_confirmed_at ? user.id : null} isOwner={isOwner}/><Suspense fallback={null}><GlobalMobileNav isOwner={isOwner} userId={user?.id||null}/></Suspense><FloatingFeedback enabled={Boolean(user?.email_confirmed_at)}/>{isOwner?<OwnerThemeQuickSwitcher/>:null}</>;
}
