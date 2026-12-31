import Image from "next/image";
import Link from "next/link";
import type { Vehicle } from "@/shared/api";
import { dashboardStyles, pageStyles as styles } from "@/shared/ui";

type Props = { vehicle: Vehicle; index: number; href: string; state: string | null; siteName?: string | undefined };

/** Véhicule d'une flotte : photo d'illustration, caractéristiques, site (vue du réseau) et disponibilité. */
export function VehicleCard({ vehicle, index, href, state, siteName }: Props) {
  return (
    <li className={styles.panel} aria-label={vehicle.registration}>
      <div className={dashboardStyles.picture}>
        <Image src={`/images/showcase/car-${(index % 4) + 1}.jpg`} alt="" fill sizes="(max-width: 48rem) 100vw, 18rem" />
      </div>
      <h2>
        <Link href={href}>{vehicle.registration}</Link>
      </h2>
      <p>
        {[vehicle.brand, vehicle.model].filter(Boolean).join(" ")} • permis {vehicle.licenceCategories.join(", ")}
      </p>
      {siteName ? <p>{siteName}</p> : null}
      <p>{state ?? "Disponibilité non chargée"}</p>
    </li>
  );
}
