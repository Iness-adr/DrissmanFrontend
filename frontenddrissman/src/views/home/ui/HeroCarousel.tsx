"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { SLIDES } from "../model/slides";
import styles from "./HeroCarousel.module.css";

const DELAY_MS = 6000;

/**
 * Défilé de photos de l'accueil. Il s'arrête au survol, quand le focus est dedans, sur demande
 * (bouton Pause, exigé par WCAG 2.2.2) et quand le visiteur a demandé moins d'animations.
 */
export function HeroCarousel({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const running = !paused && !engaged && !reduced;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setIndex(current => (current + 1) % SLIDES.length), DELAY_MS);
    return () => clearInterval(timer);
  }, [running, index]);

  const current = SLIDES[index]!;
  return (
    <section
      className={styles.hero}
      aria-roledescription="carrousel"
      aria-label="Photos de formation à la conduite"
      onMouseEnter={() => setEngaged(true)}
      onMouseLeave={() => setEngaged(false)}
      onFocus={() => setEngaged(true)}
      onBlur={() => setEngaged(false)}
    >
      <div className={styles.slides}>
        {SLIDES.map((slide, position) => (
          <div key={slide.src} className={styles.slide} data-active={position === index ? "true" : "false"} role="img" aria-label={slide.alt} aria-hidden={position === index ? undefined : true}>
            <Image src={slide.src} alt="" fill priority={position === 0} sizes="100vw" />
          </div>
        ))}
      </div>
      <div className={styles.text}>{children}</div>
      <div className={styles.controls}>
        <p className={styles.caption} aria-live={running ? "off" : "polite"}>
          {current.caption}
        </p>
        <div className={styles.dots}>
          <button type="button" className={styles.toggle} onClick={() => setPaused(value => !value)} aria-label={paused ? "Reprendre le défilement" : "Mettre le défilement en pause"}>
            {paused ? <Play size={16} aria-hidden="true" focusable="false" /> : <Pause size={16} aria-hidden="true" focusable="false" />}
          </button>
          {SLIDES.map((slide, position) => (
            <button key={slide.src} type="button" className={styles.dot} aria-label={`Photo ${position + 1} sur ${SLIDES.length}`} aria-current={position === index ? "true" : undefined} onClick={() => setIndex(position)} />
          ))}
        </div>
      </div>
    </section>
  );
}
