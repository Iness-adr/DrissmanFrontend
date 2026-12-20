# Décisions et questions ouvertes

À valider par l'équipe backend et l'enseignant. Ajouter ici tout écart entre contrat, charte, maquettes et squelette Yowyob.

## Décisions par défaut (provisoires)

À appliquer sans redemander ; chaque point est repris dans `docs/DECISIONS.md`.

1. **Forfaits d'auto-école** (Essentiel, Pro, Réseau) : aucun endpoint. Construire l'inscription d'une auto-école avec `POST /organizations` et les pièces d'agrément ; l'étape « forfait » est derrière un drapeau désactivé.
2. **Recherche publique** : seuls filtres implémentés = position et rayon, ville, quartier, catégorie de permis (`GET /public/sites`). Prix, note minimale, frais d'examen, paiement échelonné, « ouvert maintenant », « vérifié » : non implémentés.
3. **Onglet « Offres » global** : non implémenté. Les offres se consultent site par site.
4. **Favoris, bouton « Contacter », formulaire de contact** : non implémentés. La page Contact est statique (coordonnées).
5. **Avis** : afficher seulement la note moyenne et le nombre d'avis (déjà dans les sites). Liste et répartition des avis : semestre 2.
6. **Connexion** : déléguée au Kernel (SSO). Pas de formulaire d'inscription ni de « mot de passe oublié » propres à Drissman ; renvoyer vers le parcours du Kernel.
7. **Dashboards** : n'afficher que les blocs alimentés par des opérations de phase active. Les compteurs du secrétaire se calculent à partir de `GET /sites/{siteId}/enrollments` filtré par statut.
8. **Moniteur (MVP)** : planning en lecture, quotas, signalement d'absence. Démarrer/clôturer une séance, saisie des notes, avis d'aptitude : après MVP.
9. **Rôles** : le super-gérant dirige **une** organisation et ses sites ; avis, commissions et gouvernance des auto-écoles relèvent du super-administrateur.
10. **Planification** : seul le gérant planifie les séances et fixe les disponibilités des moniteurs. L'élève ne réserve pas de séance.
11. **Statuts** : l'inscription (`EnrollmentStatus`) et le dossier (`FileStatus`) sont deux badges distincts ; « partiellement soldé » se calcule depuis l'échéancier.


## Squelette Yowyob
- Routes dans `app/` à la racine (pas `src/app`). BFF Kernel existant conservé. Thème Drissman dans `src/theme/drissman-theme.css`.

## Questions ouvertes
- Services Kernel à activer, `KERNEL_API_KEY`, `yow register-client` : équipe Core.
- URL du backend Drissman (`DRISSMAN_API_URL`) : équipe backend.

### Questions issues de l'analyse du squelette (voir `docs/ARCHITECTURE.md` §6, 20/12/2026)
1. **`.gitignore`** : créé le 20/12/2026 (Next.js, `.env*` sauf `.env.example`, `node_modules`, `.next`, fichiers Claude). Question close.
2. **Kernel** : l'équipe Core confirme-t-elle que le relais d'`authorization`, `x-tenant-id`, `x-organization-id` envoyés par le navigateur est voulu, vu CLAUDE §4 ? Quel jeu de `KERNEL_ALLOWED_PATH_PREFIXES` à l'activation du Kernel ?
3. **Fichier de tokens** : garder `src/theme/drissman-theme.css` (défaut actuel) ou le déplacer vers `src/shared/theme/tokens.css` (PDF) ? Si on le garde, corriger la mention « `tokens.css` » de CLAUDE §5.
4. **Fichiers verrouillés** (`.yowyob/lock.yaml`) : accord pour modifier `.env.example` (`DRISSMAN_API_URL`), `ci.yml` (lint, tests) et `package.json` (versions, scripts) ? Un éventuel `yow upgrade` pourrait les réécrire (hypothèse).
5. **Outil de génération OpenAPI** : openapi-typescript, Orval ou autre ?
6. **Plugin de frontières ESLint** : décidé le 20/12/2026, `eslint-plugin-boundaries` 7.4.5 (version figée). Règle `entry-point` dépréciée en v7 mais conservée pour « index.ts uniquement » ; avertissement de dépréciation affiché à chaque lint, migration vers `boundaries/dependencies` à faire. `src/kernel` est classé comme couche à part (sans règle d'index, chemins imposés par le modèle) ; `entities` ne peut pas importer d'autre `entity` (à assouplir si le contrat l'exige).
7. **Emplacement des tests unitaires** : à côté du code (proposé) ou sous `tests/` ?
8. **`proxy.ts` en Next 16 avec `app/` racine** : emplacement exact à confirmer dans la documentation de la version figée.
9. **Version de Next** : `next` est en `latest` ; à figer à l'installation (Next 16 attendu).
10. **Nom `drissman-web` vs `frontenddrissman`** (`project.yaml`, `package.json`) : renommer ou garder ?
11. **Tranche `src/features/home`** : la remplacer par la vitrine à la tâche « accueil » ? Elle n'a pas de `index.ts`.

### Garde-fou du dossier généré (décidé le 20/12/2026)
`src/shared/api/generated` est ignoré par ESLint ; `scripts/check-generated.mjs` compare son empreinte à `src/shared/api/.generated.lock` (mise à jour par la seule génération, `--update`). Lancé par `npm run verify` et la CI.
