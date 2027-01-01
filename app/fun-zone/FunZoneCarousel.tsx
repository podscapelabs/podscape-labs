"use client";
import {useState} from "react";
import Link from "next/link";
import styles from "./fun-zone.module.css";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import type {WidgetSize} from "@/components/WidgetGrid";
import {gameIcon} from "@/lib/podscape-icon-catalog";
const slides = [
 {eyebrow:"FEATURED GAME",key:"word-search",title:"Word Search",description:"Find hidden isopod terms in an interactive word grid.",href:"/fun-zone/word-search",action:"Play now →",status:"Ready to play"},
 {eyebrow:"FEATURED · LOGIC",key:"colony-connections",title:"Colony Connections",description:"Sixteen isopod terms. Four hidden connections. Can you find them all?",href:"/fun-zone/colony-connections",action:"Play now →",status:"Ready to play"},
 {eyebrow:"FEATURED · QUIZ",key:"species-detective",title:"Species Detective",description:"Put your species knowledge to the test with clues and identification puzzles.",href:"/fun-zone/species-detective",action:"Play now →",status:"Ready to play"}
] as const;
export function FunZoneCarousel({size="large"}:{size?:WidgetSize}={}){
 const [slide,setSlide]=useState(0);
 const current=slides[slide];
 if(size!=="large")return <section className={styles.compactFeature} data-feature-size={size} aria-label="Featured games">
  <header><strong>Featured Games</strong><PodscapeLineIcon name={gameIcon(current.key)}/></header>
  <div className={styles.compactTitle}><strong aria-live="polite">{current.title}</strong></div>
  <div className={styles.compactActions}><Link href={current.href}>Play →</Link><button type="button" aria-label="Next featured game" onClick={()=>setSlide(i=>(i+1)%slides.length)}><PodscapeLineIcon name="arrow-right"/></button></div>
 </section>;
 return <section className={styles.carousel} data-feature-size={size} aria-label="Fun Zone featured puzzles">
   <div className={styles.carouselContent}>
    <div className={styles.featureCopy}><p className={styles.featureEyebrow}>Featured game</p><h2>{current.title}</h2><p>{current.description}</p>
    <Link className={styles.playLink} href={current.href}>{current.action}</Link></div>
    <div className={styles.featureArtwork} aria-hidden="true"><PodscapeLineIcon name={gameIcon(current.key)}/></div>
   </div>
   <div className={styles.featureFoot}><span aria-live="polite">{slide+1} of {slides.length}</span><div className={styles.carouselDots}>{slides.map((s,i)=><button type="button" aria-label={`Show ${s.title}`} aria-current={slide===i?"true":undefined} key={s.title} onClick={()=>setSlide(i)} />)}</div><button className={styles.carouselNext} type="button" aria-label="Next featured puzzle" onClick={()=>setSlide(i=>(i+1)%slides.length)}>→</button></div>
  </section>;
}
