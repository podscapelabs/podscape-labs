import Link from "next/link";
import styles from "./NotificationBell.module.css";
export function NotificationBell({count}:{count:number}){return <Link className={styles.bell} href="/account/notifications" aria-label={count?count+" unread notifications":"Notifications"}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{count>0&&<span>{count>99?"99+":count}</span>}</Link>}
