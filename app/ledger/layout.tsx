import type {ReactNode} from "react";
import {PrivatePreviewLayout} from "@/components/PrivatePreviewLayout";
import {guestIndexEnabled} from "@/lib/guest-index";
export default function LedgerLayout({children}:{children:ReactNode}){
 return guestIndexEnabled()?children:<PrivatePreviewLayout>{children}</PrivatePreviewLayout>;
}
