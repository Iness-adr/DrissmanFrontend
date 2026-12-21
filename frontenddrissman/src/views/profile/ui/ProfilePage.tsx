import { getPreferences, getProfile } from "@/entities/profile/server";
import { EditProfile } from "@/features/edit-profile";
import { NotificationPreferencesForm } from "@/features/set-notification-preferences";
import { UploadPhoto } from "@/features/upload-photo";
import { pageStyles as styles } from "@/shared/ui";

export async function ProfilePage() {
  const [profile, preferences] = await Promise.all([getProfile(), getPreferences()]);
  // Seule une adresse web est affichée (jamais « javascript: » ou « data: »).
  const photo = profile.photoUrl && /^https?:\/\//.test(profile.photoUrl) ? profile.photoUrl : null;
  return (
    <div className={styles.page}>
      <h1>Mon profil</h1>
      <section className={styles.panel} aria-labelledby="photo">
        <h2 id="photo">Photo</h2>
        {/* Adresse fournie par le backend, d'un domaine inconnu à la compilation : next/image ne s'applique pas. */}
        {photo ? <img src={photo} alt="Ma photo actuelle" width={128} height={128} referrerPolicy="no-referrer" /> : <p>Aucune photo.</p>}
        <UploadPhoto />
      </section>
      <section className={styles.panel} aria-labelledby="informations">
        <h2 id="informations">Mes informations</h2>
        <EditProfile profile={profile} />
      </section>
      <section className={styles.panel} aria-labelledby="preferences">
        <h2 id="preferences">Préférences de notification</h2>
        <NotificationPreferencesForm initial={preferences} />
      </section>
    </div>
  );
}
