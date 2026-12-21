import { pageStyles as styles } from "@/shared/ui";
import { PHOTO_CREDITS } from "../model/credits";

/** Attribution exigée par la licence des photos (CC BY-SA 4.0). */
export function CreditsPage() {
  return (
    <main className={styles.page}>
      <h1>Crédits des photos</h1>
      <p>Photos d’illustration issues de Wikimedia Commons, recadrées et compressées, sous la licence indiquée pour chacune. Elles ne représentent aucune auto-école de la plateforme.</p>
      <ul className={styles.list}>
        {PHOTO_CREDITS.map(photo => (
          <li key={photo.source}>
            <a href={photo.source} rel="noreferrer">
              {photo.title}
            </a>
            , par {photo.author} ({photo.license})
          </li>
        ))}
      </ul>
      <p>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" rel="license noreferrer">
          Texte de la licence
        </a>
      </p>
    </main>
  );
}
