"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { formatCount, formatRating } from "@/entities/site";
import { formatMoney } from "@/shared/lib";
import { Alert, ButtonLink } from "@/shared/ui";
import styles from "./SitesMap.module.css";

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  photoUrl?: string;
  rating?: number;
  reviews?: number;
  price?: number;
};

const CAR = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 11l2-5h10l2 5M4 11h16v6H4zM7 17v2M17 17v2"/></svg>';
/** Largeur minimale (en degrés) de la zone affichée autour d'un point isolé : environ 20 km. */
const MIN_SPAN = 0.2;
const OSM = "&copy; les contributeurs d’OpenStreetMap";
/** Au-delà, sans aucune tuile reçue, le fond de carte est tenu pour indisponible. */
const TILE_TIMEOUT = 10_000;
/**
 * OpenStreetMap refuse les requêtes sans Referer (image « Access blocked »), or le site envoie
 * `Referrer-Policy: same-origin`. Les tuiles reçoivent l'origine seule, jamais le chemin ni les critères.
 */
const TILE_OPTIONS = { maxZoom: 19, attribution: OSM, referrerPolicy: "strict-origin-when-cross-origin" } as const;

/** Carte OpenStreetMap des sites (maquette 10). Le navigateur charge les fonds chez OpenStreetMap. */
export function SitesMap({ points, showCard = true, label }: { points: MapPoint[]; showCard?: boolean; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, Marker>());
  const [selected, setSelected] = useState(points[0]?.id);
  // Change quand les repères viennent d'être posés.
  const [drawn, setDrawn] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const current = points.find(point => point.id === selected) ?? points[0];
  // La carte n'est reconstruite que si les points changent.
  const signature = points.map(point => `${point.id}:${point.latitude},${point.longitude}`).join("|");
  const latest = useRef(points);
  const latestCard = useRef(showCard);
  useEffect(() => {
    latest.current = points;
    latestCard.current = showCard;
  });

  useEffect(() => {
    let map: LeafletMap | undefined;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const found = markers.current;
    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !container.current) return;
      map = L.map(container.current, { zoomControl: false, scrollWheelZoom: false });
      const base = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", TILE_OPTIONS);
      const humanitarian = L.tileLayer("https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png", TILE_OPTIONS);
      // Aucune tuile reçue : ni fond ni repères isolés, la liste reste seule.
      let received = 0;
      const fail = () => {
        if (received === 0 && !cancelled) setUnavailable(true);
      };
      base.on("tileload", () => (received += 1));
      base.on("load", () => fail());
      timeout = setTimeout(fail, TILE_TIMEOUT);
      L.control.zoom({ position: "topright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" }).addTo(map);
      L.control.layers({ Plan: base, Contraste: humanitarian }, undefined, { position: "topright" }).addTo(map);
      const list = latest.current;
      for (const point of list) {
        const marker = L.marker([point.latitude, point.longitude], {
          title: point.name,
          alt: point.name,
          icon: L.divIcon({ className: styles.pin, html: CAR, iconSize: [30, 30], iconAnchor: [15, 30] })
        }).addTo(map);
        marker.on("click", () => setSelected(point.id));
        marker.on("keypress", () => setSelected(point.id));
        found.set(point.id, marker);
      }
      // La marge basse laisse les repères au-dessus de la vignette quand elle recouvre la carte (grands écrans).
      const overlaid = latestCard.current && window.matchMedia("(min-width: 48rem)").matches;
      const margins = { paddingTopLeft: [32, 48] as [number, number], paddingBottomRight: [32, overlaid ? 120 : 32] as [number, number], maxZoom: 14 };
      if (list.length > 0) {
        const zone = L.latLngBounds(list.map(point => [point.latitude, point.longitude]));
        map.fitBounds(zone, margins);
        // La carte reste sur la zone des auto-écoles : pas de fond de carte chargé pour des régions où il n'y en a aucune.
        const limits = zone.pad(0.6);
        const width = limits.getEast() - limits.getWest();
        const height = limits.getNorth() - limits.getSouth();
        if (width < MIN_SPAN) limits.extend([limits.getSouth(), limits.getWest() - (MIN_SPAN - width) / 2]).extend([limits.getNorth(), limits.getEast() + (MIN_SPAN - width) / 2]);
        if (height < MIN_SPAN) limits.extend([limits.getSouth() - (MIN_SPAN - height) / 2, limits.getWest()]).extend([limits.getNorth() + (MIN_SPAN - height) / 2, limits.getEast()]);
        map.setMaxBounds(limits);
        map.setMinZoom(Math.min(map.getZoom(), map.getBoundsZoom(limits)));
      } else map.setView([3.87, 11.52], 12);
      // La vue est posée avant de demander les tuiles.
      base.addTo(map);
      setDrawn(count => count + 1);
    });
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      found.clear();
      map?.remove();
    };
  }, [signature]);

  // Le repère de l'auto-école choisie passe en orange.
  useEffect(() => {
    for (const [id, marker] of markers.current) {
      const chosen = id === current?.id;
      marker.getElement()?.classList.toggle(styles.active!, chosen);
      marker.setZIndexOffset(chosen ? 1000 : 0);
    }
  }, [current?.id, drawn]);

  if (unavailable) {
    return (
      <div data-map="off">
        <Alert variant="warning">La carte est indisponible pour le moment. La liste des auto-écoles reste complète.</Alert>
      </div>
    );
  }

  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.map} role="region" aria-label={label} />
      {showCard && current ? (
        <div className={styles.popup}>
          <div className={styles.thumb}>{current.photoUrl?.startsWith("/") ? <Image src={current.photoUrl} alt="" fill sizes="8rem" /> : null}</div>
          <div className={styles.text}>
            <strong>{current.name}</strong>
            {current.rating !== undefined ? (
              <span>
                <span aria-hidden="true" className={styles.star}>
                  ★
                </span>{" "}
                {formatRating(current.rating)} ({formatCount(current.reviews ?? 0)} avis)
              </span>
            ) : null}
            {current.price !== undefined ? <span>À partir de {formatMoney(current.price)}</span> : null}
          </div>
          <ButtonLink href={`/sites/${current.id}`} variant="primary" aria-label={`Voir ${current.name}`}>
            Voir
          </ButtonLink>
        </div>
      ) : null}
    </div>
  );
}
