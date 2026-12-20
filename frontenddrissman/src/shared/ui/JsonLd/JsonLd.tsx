/**
 * Données structurées pour les moteurs de recherche. Le texte vient de l'API : chaque « < » est échappé
 * pour qu'aucune valeur ne puisse fermer la balise `script`.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json">{JSON.stringify(data).replace(/</g, "\\u003c")}</script>;
}
