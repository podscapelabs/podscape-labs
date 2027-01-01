import styles from "./PortalLoading.module.css";
export function PortalLoading({title}:{title:string}){
 return <main className={styles.page} aria-busy="true"><span className={styles.status} role="status">Opening {title}…</span><div aria-hidden="true" className={styles.hero}><span className={styles.mark}/><span className={styles.heading}/><span className={styles.search}/></div><div className={styles.grid} aria-hidden="true">{[0,1,2,3].map(i=><div className={styles.card} key={i}><span/><span/><span/></div>)}</div></main>;
}
