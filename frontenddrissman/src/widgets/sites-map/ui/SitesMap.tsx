"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/shared/lib";
import { ButtonLink } from "@/shared/ui";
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
const OSM = "&copy; les contributeurs d’OpenStreetMap";

/** Carte OpenStreetMap des sites (maquette 10). Le navigateur charge les fonds chez OpenStreetMap. */
export function SitesMap({ points, showCard = true, label }: { points: MapPoint[]; showCard?: boolean; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, Marker>());
  const [selected, setSelected] = useState(points[0]?.id);
  // Change quand les repères viennent d'être posés.
  const [drawn, setDrawn] = useState(0);
  const current = points.find(point => point.id === selected) ?? points[0];
  // La carte n'est reconstruite que si les points changent.
  const signature = points.map(point => `${point.id}:${point.latitude},${point.longitude}`).join("|");
  const latest = useRef(points);
  useEffect(() => {
    latest.current = points;
  });

  useEffect(() => {
    let map: LeafletMap | undefined;
    let cancelled = false;
    const found = markers.current;
    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !container.current) return;
      map = L.map(container.current, { zoomControl: false, scrollWheelZoom: false });
      const base = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM }).addTo(map);
      const humanitarian = L.tileLayer("https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM });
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
      if (list.length > 0) map.fitBounds(L.latLngBounds(list.map(point => [point.latitude, point.longitude])), { padding: [32, 32], maxZoom: 14 });
      else map.setView([3.87, 11.52], 12);
      setDrawn(count => count + 1);
    });
    return () => {
      cancelled = true;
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

  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.map} role="region" aria-label={label} />
      {showCard && current ? (
        <div className={styles.popup}>
          <div className={styles.thumb}>{current.photoUrl?.startsWith("/") ? <Image src={current.photoUrl} alt="" fill unoptimized /> : null}</div>
          <div className={styles.text}>
            <strong>{current.name}</strong>
            {current.rating !== undefined ? (
              <span>
                <span aria-hidden="true" className={styles.star}>
                  ★
                </span>{" "}
                {current.rating.toFixed(1)} ({current.reviews ?? 0} avis)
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
