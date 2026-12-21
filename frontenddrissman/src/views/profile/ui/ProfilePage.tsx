import { Bell, ShieldCheck, UserRound } from "lucide-react";
import { getPreferences, getProfile } from "@/entities/profile/server";
import { EditProfile } from "@/features/edit-profile";
import { NotificationPreferencesForm } from "@/features/set-notification-preferences";
import { UploadPhoto } from "@/features/upload-photo";
import { getSessionContext, rolesOf } from "@/shared/auth";
import { SPACES } from "@/shared/config";
import styles from "./ProfilePage.module.css";

export async function ProfilePage() {
  const [profile, preferences, context] = await Promise.all([getProfile(), getPreferences(), getSessionContext()]);
  // Seule une adresse web est affichée (jamais « javascript: » ou « data: »).
  const photo = profile.photoUrl && /^https?:\/\//.test(profile.photoUrl) ? profile.photoUrl : null;
  const name = `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() || context.displayName;
  // Un élève n'a pas d'affectation dans le contexte.
  const roles = rolesOf(context).map(role => SPACES[role].label);

  return (
    <div className={styles.page}>
      <h1>Mon profil</h1>
      <div className={styles.columns}>
        <aside className={styles.card} aria-label="Mon compte">
          {/* Adresse fournie par le backend, d'un domaine inconnu à la compilation : next/image ne s'applique pas. */}
          {photo ? (
            <img className={styles.photo} src={photo} alt="Ma photo actuelle" width={128} height={128} referrerPolicy="no-referrer" />
          ) : (
            <span className={styles.photo}>
              <UserRound size={56} aria-hidden="true" focusable="false" />
              <span className="sr-only">Aucune photo.</span>
            </span>
          )}
          <p className={styles.name}>{name}</p>
          <p className={styles.role}>{roles.length > 0 ? roles.join(", ") : SPACES.ELEVE.label}</p>
          <UploadPhoto />
          <nav aria-label="Sections du profil">
            <a href="#informations">
              <UserRound size={18} aria-hidden="true" focusable="false" />
              Mes informations
            </a>
            <a href="#preferences">
              <Bell size={18} aria-hidden="true" focusable="false" />
              Mes préférences
            </a>
            <a href="#securite">
              <ShieldCheck size={18} aria-hidden="true" focusable="false" />
              Sécurité
            </a>
          </nav>
        </aside>
        <div className={styles.sections}>
          <section id="informations" className={styles.card} aria-labelledby="titre-informations">
            <h2 id="titre-informations">Mes informations</h2>
            <EditProfile profile={profile} />
          </section>
          <section id="preferences" className={styles.card} aria-labelledby="titre-preferences">
            <h2 id="titre-preferences">Préférences de notification</h2>
            <NotificationPreferencesForm initial={preferences} />
          </section>
          <section id="securite" className={styles.card} aria-labelledby="titre-securite">
            <h2 id="titre-securite">Sécurité</h2>
            <p>Votre mot de passe est géré par le service de connexion : le changement se fait depuis ce service.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
