import {redirect} from "next/navigation";
import {managerCollectionHref} from "@/lib/manager-views";
export const dynamic="force-dynamic";
// Preserve existing bookmarks, QR workflows and custom shortcuts.
export default async function MyColoniesPage({searchParams}:{searchParams:Promise<{intent?:string;species?:string;view?:string;q?:string}>}){
 redirect(managerCollectionHref(await searchParams));
}
