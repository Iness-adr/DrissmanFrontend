"use client";

import { useRouter } from "next/navigation";
import { ACTIVE_SITE_COOKIE } from "@/shared/config";
import { useHydrated } from "@/shared/lib";
import { Select } from "@/shared/ui";

export type SiteSwitcherProps = { sites: { id: string; label: string }[]; activeId: string };

/** Choix du site actif, mémorisé dans un cookie d'affichage ; le backend contrôle les droits. */
export function SiteSwitcher({ sites, activeId }: SiteSwitcherProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  if (sites.length < 2) return <p>{sites[0]?.label}</p>;
  return (
    <Select
      label="Site actif"
      value={activeId}
      disabled={!hydrated}
      options={sites.map(site => ({ value: site.id, label: site.label }))}
      onChange={event => {
        document.cookie = `${ACTIVE_SITE_COOKIE}=${encodeURIComponent(event.target.value)}; Path=/; SameSite=Lax; Max-Age=31536000`;
        router.refresh();
      }}
    />
  );
}
