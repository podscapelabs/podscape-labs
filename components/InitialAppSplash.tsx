"use client";
import {useLayoutEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {PodscapeLineIcon} from "./PodscapeLineIcon";
import styles from "@/app/app/loading.module.css";
export function InitialAppSplash(){const path=usePathname();const [ready,setReady]=useState(false);useLayoutEffect(()=>{setReady(true)},[]);if(ready||path!=="/app")return null;return <div style={{position:"fixed",inset:0,zIndex:2000,background:"var(--surface)"}}><main className={styles.page} aria-label="Opening PodScape" aria-busy="true"><div className={styles.content}><span className={styles.appMark}><PodscapeLineIcon name="leaf"/></span><div className={styles.brand}><h1>PodScape</h1><span>LABS</span></div><div className={styles.progress}><span/></div></div></main></div>}
