import { getMySlots } from "@/entities/availability/server";
import { SetAvailability } from "@/features/set-availability";
import { dashboardStyles as styles } from "@/shared/ui";

/** Plages habituelles de l'élève : indicatives (décision 6). */
export async function MyAvailabilityPage() {
  const slots = await getMySlots();
  return (
    <div className={styles.page}>
      <h1>Mes disponibilités</h1>
      <p>Indiquez quand vous êtes habituellement libre, à l’heure de Douala. Votre auto-école en tient compte pour planifier vos séances, et vous prévient si une séance tombe en dehors.</p>
      <p>Sans plage indiquée, vous êtes considéré comme disponible à tout moment.</p>
      <section className={styles.panel} aria-labelledby="plages">
        <h2 id="plages">Plages habituelles</h2>
        <SetAvailability owner={{ kind: "student" }} initial={slots} />
      </section>
    </div>
  );
}
