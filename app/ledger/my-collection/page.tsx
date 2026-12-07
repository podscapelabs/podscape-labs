import {redirect} from "next/navigation";
import {managerCollectionHref} from "@/lib/manager-views";
export default async function LegacyCollectionPage({searchParams}:{searchParams:Promise<{view?:string;species?:string;focus?:string;q?:string;intent?:string}>}){const p=await searchParams;redirect(managerCollectionHref({view:p.view,species:p.species||p.focus,q:p.q,intent:p.intent}));}
