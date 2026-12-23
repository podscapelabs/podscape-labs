import Link from "next/link";
import {notFound} from "next/navigation";
import {vendorThread} from "./context";
import {previewMessages} from "./thread";
import {Composer} from "./Composer";
import {PreviewMessages} from "./PreviewMessages";
import styles from "@/app/ledger/requests/requests.module.css";
export async function VendorThreadView({vendor,keeper}:{vendor:string;keeper?:string}){
 const thread=await vendorThread(vendor,keeper);
 if(!thread)notFound();
 const preview=previewMessages();
 return <main className={styles.page}><Link href="/account/notifications?category=messages">← Messages</Link>
 <h1>{thread.name}</h1>{thread.rows.map(r=><article key={r.id} className={styles.card}><strong>{r.event_key.startsWith(thread.prefix+thread.userId+":")?"You":thread.isVendor?"Keeper":thread.name}</strong><p>{r.body}</p></article>)}
 {preview&&<PreviewMessages user={thread.userId} vendor={thread.vendorId}/>}
 <section className={styles.card}><Composer vendor={thread.vendorId} keeper={thread.keeper} user={thread.userId} name={thread.name} preview={preview}/></section></main>;
}
