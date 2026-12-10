"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import styles from "./AchievementToast.module.css";
import {PodscapeLineIcon} from "./PodscapeLineIcon";

export type AchievementNotice = { id: string; title: string; description: string; exp: number; hidden?:boolean };
const EVENT = "podscape:achievement-unlocked";

export function announceAchievement(notice: AchievementNotice) {
  window.dispatchEvent(new CustomEvent<AchievementNotice>(EVENT, { detail: notice }));
}

export function AchievementToast() {
  const [queue, setQueue] = useState<AchievementNotice[]>([]);
  const current = queue[0];
  const seen = useRef(new Set<string>());
  useEffect(() => {
    const receive = (event: Event) => {
      const notice = (event as CustomEvent<AchievementNotice>).detail;
      if (!notice || typeof notice.id !== "string") return;
      if(seen.current.has(notice.id))return;
      seen.current.add(notice.id);
      if(seen.current.size>500){const oldest=seen.current.values().next().value;if(oldest)seen.current.delete(oldest)}
      setQueue(prev => [...prev, notice]);
    };
    window.addEventListener(EVENT, receive);
    return () => window.removeEventListener(EVENT, receive);
  }, []);
  useEffect(() => {
    if (!current) return;
    const timeout = window.setTimeout(() => setQueue(prev => prev.slice(1)), 5500);
    return () => window.clearTimeout(timeout);
  }, [current?.id]);
  const dismiss = () => setQueue(prev => prev.slice(1));
  const dismissAll = () => setQueue([]);
  if (!current) return null;
  return createPortal(<aside className={styles.toast} data-hidden={current.hidden===true?"true":undefined} role="status" aria-live="polite" aria-atomic="true">
    <div className={styles.icon} aria-hidden="true"><PodscapeLineIcon name="achievement" /></div>
    <div className={styles.content}>
      <div className={styles.eyebrow}>{current.hidden?"Hidden Achievement Discovered!":"Achievement unlocked!"}</div>
      <strong>{current.title}</strong>
      <div className={styles.description}>{current.description}</div>
      <div className={styles.rewards}>+{current.exp} EXP{queue.length>1?` · ${queue.length-1} more`:null}</div>
      <Link className={styles.link} href="/account/progress" onClick={dismissAll}>View achievements →</Link>
    </div>
    <button className={styles.close} type="button" aria-label="Dismiss achievement" onClick={dismiss}>×</button>
  </aside>, document.body);
}
