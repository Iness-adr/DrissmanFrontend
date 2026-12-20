/** Noms des cookies. Le préfixe `__Host-` impose Secure, Path=/ et interdit le partage entre sous-domaines. */
export const SESSION_COOKIE = "__Host-drissman_session";
/** Cookie de courte durée qui garde `state`, le vérificateur PKCE et la page visée pendant la connexion. */
export const LOGIN_FLOW_COOKIE = "__Host-drissman_login";
/** Préférence d'affichage (site actif) : ne donne aucun droit, lisible par le navigateur. */
export const ACTIVE_SITE_COOKIE = "drissman_site";
