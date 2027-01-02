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
4. **Fichiers verrouillés** (`.yowyob/lock.yaml`) : accord donné le 20/12/2026 pour `.env.example`, `ci.yml` et `package.json` (modifiés). Reste ouvert : un éventuel `yow upgrade` pourrait les réécrire (hypothèse). `Dockerfile` non modifié : il utilise encore `npm install` (le lockfile est pris en compte, `npm ci` serait plus strict).
5. **Outil de génération OpenAPI** : tranché, `@hey-api/openapi-ts` (voir « Couche API »).
6. **Plugin de frontières ESLint** : décidé le 20/12/2026, `eslint-plugin-boundaries` 7.4.5 (version figée). Règle `entry-point` dépréciée en v7 mais conservée pour « index.ts uniquement » ; avertissement de dépréciation affiché à chaque lint, migration vers `boundaries/dependencies` à faire. `src/kernel` est classé comme couche à part (sans règle d'index, chemins imposés par le modèle) ; `entities` ne peut pas importer d'autre `entity` (à assouplir si le contrat l'exige).
7. **Emplacement des tests unitaires** : décidé le 20/12/2026, à côté du code (`*.test.ts(x)`) ; `tests/` pour e2e, mocks MSW et tests de lint.
8. **`proxy.ts` en Next 16 avec `app/` racine** : emplacement exact à confirmer dans la documentation de la version figée.
9. **Version de Next** : figée à 16.5.3 le 20/12/2026 (toutes les dépendances sont exactes, lockfile commité). TypeScript 6.0.3 (`eslint-config-next` exige < 6.1).
10. **Nom `drissman-web` vs `frontenddrissman`** (`project.yaml`, `package.json`) : renommer ou garder ?
11. **Tranche `src/features/home`** : la remplacer par la vitrine à la tâche « accueil » ? Elle n'a pas de `index.ts`.

### Garde-fou du dossier généré (décidé le 20/12/2026)
`src/shared/api/generated` est ignoré par ESLint ; `scripts/check-generated.mjs` compare son empreinte à `src/shared/api/.generated.lock` (mise à jour par la seule génération, `--update`). Lancé par `npm run verify` et la CI.

### Socle technique (20/12/2026)
- **Node** : aligné sur Node 22 (`project.yaml`, CI, Dockerfile) le 20/12/2026 ; `engines.node` = `>=22`, `.nvmrc` = 22. Vitest 5.1.2, jsdom 31.3.0, MSW 3.0.12 (option `onUnhandledFrame` à la place de `onUnhandledRequest`), jest-dom 8.0.0, `@types/node` 22.
- **ESLint 10.17.0** alors que `eslint-config-next` 16.5.3 déclare viser ESLint 9 : npm affiche des avertissements de pairs, le lint fonctionne. Repasser à ESLint 9 si un problème apparaît.
- **Zod 4** : `z.uuid()` refuse l'identifiant de tenant du modèle Yowyob (`11111111-…`) ; `z.guid()` est utilisé pour les identifiants de tenant.
- **`next dev`** réécrit `next-env.d.ts` (chemins `.next/dev`) et crée `AGENTS.md` : ces deux changements ne sont pas commités. À décider : ignorer `AGENTS.md` ?
- **e2e** : en local `npm run e2e` démarre `next dev` ; en CI (`CI=true`) il démarre `next start` après le build.

### Thème et composants partagés (20/12/2026)
- **Libellés de statut** : le PDF (§8.2) donne une tonalité par groupe de valeurs (ex. `PENDING`, `UNDER_REVIEW`, `SUBMITTED`, `PENDING_REVIEW` → « En attente »). `src/shared/theme/status.ts` garde la tonalité, la couleur et l'icône du PDF mais affiche un libellé propre à chaque valeur (« En cours d'examen », « Soumis »…), plus informatif pour l'utilisateur. `COMPLETE` et `SUCCEEDED` restent « Validé ». À valider avec l'enseignant.
- **Valeurs « Proposition » du PDF**, utilisées telles quelles : `DRAFT`, `PLANNED`, `DUE`, `DEACTIVATED` (neutre) ; `FAILED`, `ABSENT` (rejeté) ; `CANCELLED`, `TERMINATED`, `REFUNDED` (archivé) ; `COMPLETED`, `PAID`, `PUBLISHED` (validé).
- **Valeurs du contrat absentes du PDF**, proposées par ce projet (à valider) : `VALID` (validé), `INACTIVE` (neutre), `REQUESTED` (en attente), `APPROVED`, `ACCEPTED`, `JUSTIFIED`, `RESOLVED` (validé), `AMENDMENT_ISSUED`, `OPEN` (en cours), `EFFECTIVE` (actif), `DECLINED`, `JUSTIFICATION_REJECTED` (refusé), `RECORDED` (neutre), `AWAITING_JUSTIFICATION`, `REPORTED` (action requise), `JUSTIFICATION_SUBMITTED`, `AWAITING_VERIFICATION` (en attente), `HIDDEN` (archivé). Une valeur inconnue affiche « Statut inconnu » (neutre), jamais la valeur technique.
- **Test des statuts** : la liste des valeurs du contrat est recopiée dans `StatusBadge.test.tsx` ; elle peut dériver si le contrat change, la génération des types la remplacera.
- **Contrastes (écart avec la charte)** : `--text-secondary` passe de `#64748B` à `#566579`. `#64748B` fait 4,76:1 sur blanc mais 4,43:1 sur `--bg-dashboard` et 4,33:1 sur `--bg-mist` (mesuré par axe). Ajout des tokens `--status-validated-text` (#15803D), `--status-pending-text` (#92400E), `--status-archived-text` (#64748B) et `--btn-primary-hover-text` (#0A2A47) selon le PDF §8.3. `--text-subtle` (#94A3B8) n'est utilisé nulle part dans les composants.
- **Polices** : Plus Jakarta Sans et Inter, sous-ensemble `latin` variable, copiées depuis `@fontsource-variable/*` dans `src/shared/theme/fonts/` (licence OFL, voir le README du dossier) et chargées par `next/font/local`. Les deux paquets restent en `devDependencies` pour pouvoir mettre les fichiers à jour. Variables CSS `--font-face-heading` et `--font-face-body` posées sur `<html>` ; `--font-heading` et `--font-body` les utilisent.
- **Nouvelles dépendances** : `lucide-react` (icônes, CLAUDE.md §5) et `@axe-core/playwright` (contrôle d'accessibilité automatique). Aucune bibliothèque de composants : tout est écrit sur des éléments natifs (`dialog`, `select`, `input`, `table`).
- **/dev/ui** : répond 404 en production sauf si `ENABLE_DEV_UI=true` (défini uniquement pour le serveur de test e2e, dans `playwright.config.ts`). Vérifié le 20/12/2026 : 404 sans drapeau, 200 avec.
- **Pagination** : `page` à partir de 0 et `size` de 1 à 100, comme dans le contrat ; le tri s'envoie au format `champ` ou `-champ` (`sortToParam`). Les composants ne trient ni ne découpent jamais les lignes.
- **Toast** : une erreur reste affichée jusqu'à fermeture ; les autres disparaissent après 6 s, sauf survol ou focus.
- **Test des couleurs en dur** : `tests/lint/no-hardcoded-colors.test.ts` échoue si un fichier CSS autre que `drissman-theme.css` contient une couleur, un nom de couleur ou une `font-family` en dur.
- **Captures** : `docs/captures/ui-mobile.png` (375 px) et `ui-bureau.png` (1280 px), page entière, prises sur le build de production avec `CAPTURE=1 CI=true npx playwright test tests/e2e/dev-ui.spec.ts -g "aucune violation"`.
- **Non fait** : aucune règle de focus piégé pour `Toast`, pas de `Combobox` ni de sélecteur de date (non demandés).

## Couche API (prompt 4)

- **Générateur** : `@hey-api/openapi-ts`, version figée (encore 0.x). Compatible TypeScript 6, contrairement à `openapi-typescript` + `openapi-fetch` (TypeScript 5). Étiquette « Intégrations » exclue. `engines.node` passe à `>=22.18`.
- **Client `fetch`** : le générateur recommande son client Next.js pour les options de cache `next` ; à réexaminer quand la vitrine aura besoin de revalidation.
- **Rendu serveur** : les pages publiques appellent `DRISSMAN_API_URL` directement, sans jeton. Le relais `/api/bff` et la session sont au prompt 5 : en attendant, aucun appel navigateur n'atteint un backend.
- **Question ouverte** : le contrat ne précise pas la langue de `errors[].message` ; il est affiché tel quel sous le champ.
- **Question ouverte** : `If-Match` n'est exigé que sur certaines opérations, et seules certaines lectures déclarent `ETag`. À confirmer : ETag renvoyé par `GET /sites/{siteId}`, `/offers/{offerId}`, `/lessons/{lessonId}`, `/vehicles/{vehicleId}`.
- **Mocks** : valeurs synthétiques tirées des schémas (première valeur des énumérations), sans cohérence métier entre opérations.

## BFF, session, navigation (prompt 5)

- **Connexion (hypothèse)** : redirection vers le Kernel, retour sur `/callback` avec un code, échange côté serveur, `state` et PKCE. Seul le fournisseur `fake` existe (`scripts/fake-kernel.mjs`, protocole inventé).
- **À obtenir de l'équipe Core** : adresses d'autorisation, de jeton et de déconnexion ; flux (OIDC ?) et PKCE ; identifiant client et secret ; format et taille du jeton ; durée de vie et **rafraîchissement** (aucun aujourd'hui : on se reconnecte) ; révocation.
- **`permissions` de `GET /me/context`** : le contrat n'énumère pas les valeurs ; le menu dépend donc du rôle et de la phase seulement.
- **Noms des sites** : `assignments` ne donne que des identifiants. Noms lus par `getSite` / `listOrganizationSites` ; moniteur et élève n'y ont pas droit et voient « Site 1 ». Le site actif est une préférence d'affichage (cookie `drissman_site`).
- **Déploiement** : `.yowyob/project.yaml` indique `pathPrefix: /DrissmanFrontend`, mais `next.config.ts` n'a pas de `basePath`. À trancher avant la mise en production (redirections et cookies concernés).
- **En-têtes de sécurité** ajoutés dans `next.config.ts`.

## Vitrine publique (prompt 6)

### Écarts entre maquettes et contrat (éléments omis)
| Élément | Maquettes | Raison |
|---|---|---|
| Vue carte, repères | 01, 04, 05, 10 | `PublicSiteSummary` n'a pas de coordonnées (seule la fiche les donne) ; **reportée** |
| Photos, logos, bannières | 04, 05, 08, 10 | Aucune donnée |
| « À partir de … FCFA » sur les cartes | 04, 05 | La recherche ne renvoie aucun prix |
| Texte « À propos », arguments (moniteurs qualifiés, taux de réussite) | 04, 05 | Aucune donnée |
| Onglets Équipe, Véhicules, FAQ ; avis détaillés et répartition | 04, 05 | Aucune donnée (avis : semestre 2) |
| Favoris, « Contacter » | 04, 05 | Décision par défaut n° 4 |
| « S'inscrire », « Souscrire », « Sélectionner » | 04, 05, 07 | Hors domaine Vitrine (prompt d'inscription) |
| Filtres prix, note, frais d'examen, paiement échelonné, ouvert, vérifié | 04, 05 | Non acceptés par `GET /public/sites` (le badge « Vérifié » est affiché) |
| Onglet « Offres » global, mention « Populaire » | 04, 05 | Aucune opération ni donnée |
| Tri « Pertinence » | 04, 05 | Le contrat ne liste pas les champs de `sort` autorisés |

### Choix et questions ouvertes
- **Demande à l'équipe backend** : ajouter les coordonnées (`location`) à `PublicSiteSummary` pour la carte ; ajouter un prix d'appel si les cartes doivent l'afficher ; lister les champs de tri.
- **Comparateur** : 3 offres au plus (choix d'interface) ; sélection gardée dans `localStorage`, adresse `/comparateur?offre=…` partageable.
- **Ville et quartier** : saisie libre, le contrat n'offrant aucune liste.
- **Position** : arrondie à environ 100 m avant d'être mise dans l'adresse.
- **`MAP_SERVICE_UNAVAILABLE`** : le contrat ne le déclare pas sur `searchSites` ; géré quand même (la position est abandonnée).
- **Plan du site** : limité à 1 000 sites, sans les offres.
- **`APP_BASE_URL`** est nécessaire en production pour les adresses canoniques, le plan du site et les données structurées.
- **Accueil** : la démonstration Yowyob n'est plus affichée ; `src/features/home` est conservé mais inutilisé.

### Mesure Lighthouse (20/12/2026)
Lighthouse 12.8.2, build de production, faux backend, profil mobile par défaut. Accessibilité **100** et SEO **100** sur `/`, `/sites`, une fiche de site, une offre et le comparateur. Les catégories performance et bonnes pratiques n'ont pas été mesurées.

## Tunnel d'inscription et paiement (prompt 7)

Parcours détaillé : `docs/PARCOURS-INSCRIPTION.md`.

### Décisions
- **Version des conditions** : `POST /enrollments/{id}/submission` exige `termsVersion`, mais le contrat ne dit pas d'où vient ce numéro ni où lire un texte de conditions générales. Choix (validé) : on affiche les conditions d'annulation et de remboursement de l'offre et on envoie `offerVersionId` de l'inscription. Aucun texte juridique n'est inventé. **Question au backend** : quelle valeur attendez-vous ?
- **L'élève n'a pas d'affectation** : le contrat l'autorise « parce que le dossier lui appartient ». La coque ouvre donc `/eleve` à tout utilisateur connecté, et `/espace` y envoie ceux qui n'ont aucun rôle (au lieu de « Aucun espace disponible »).
- **Codes d'erreur du prompt rattachés à d'autres opérations** : `ACTIVE_ENROLLMENT_EXISTS` est déclaré sur l'activation d'une inscription et `REGISTRATION_ALREADY_EXISTS` sur la création d'une auto-école, pas sur le tunnel. Messages et actions sont prévus quand même (« Voir mes inscriptions »), au cas où le backend les renverrait à la création du dossier.
- **Intention d'idempotence** : une clé par intention (`drissman:<opération>:<objet>` dans `sessionStorage`). Conservée après un échec transitoire (réseau, 502/504) et après un rechargement ; renouvelée après un refus définitif ou une nouvelle tentative volontaire ; effacée après un succès. Sans `sessionStorage`, la clé ne vit que le temps de la page.
- **Paiement** : le `201` du POST ne prouve rien (même annoncé `SUCCEEDED`) ; seule la relecture `GET /payments/{id}` conclut. Suivi à 2 s puis jusqu'à 10 s ; après 5 minutes sans réponse définitive l'écran dit « non confirmé » et propose de vérifier, sans conclure. « Payé » n'est affiché que d'après le compte lu sur le serveur (`GET /enrollments/{id}/account`).
- **Reprise** : au rechargement, la page serveur lit les 50 paiements les plus récents (tri du serveur) et reprend le suivi du paiement `PENDING` de l'échéance. Limite : au-delà de 50 paiements pour une inscription, un paiement très ancien ne serait pas retrouvé.
- **`returnUrl`** : `/eleve/inscriptions/{id}?paiement=retour`. Le contrat ne précise pas si le fournisseur l'ajoute à `redirectUrl` ; la page de retour ne prouve rien et n'affiche aucun droit. `redirectUrl` n'est suivie qu'en `https` (boucle locale hors production, pour le faux fournisseur).
- **Téléphone Mobile Money** : 9 chiffres commençant par 6, avec ou sans 237 ; envoyé sous la forme `237XXXXXXXXX`. **Question au backend** : format attendu, et distinction Orange/MTN par préfixe ?
- **Pièces** : PDF, JPEG, PNG, 5 Mo au plus (choix d'interface). **Question au backend** : formats, taille maximale, durée de conservation. Les pièces d'une version précédente ne sont pas listées (seule la plus récente est montrée).
- **Dates de calendrier** : `AccountInstallment.dueDate` est de type `date` (sans heure) : affichée par `formatCalendarDate`, sans conversion de fuseau (qui pourrait décaler le jour).
- **Sans TanStack Query** : les lectures sont faites par les pages serveur et rafraîchies par `router.refresh()` ; le suivi du paiement est une machine d'états pure (`features/pay-installment/model/paymentMachine.ts`) pilotée par un hook.
- **Reçu** : téléchargé par `fetch` (blob) pour afficher `PAYMENT_NOT_SUCCEEDED` dans la page plutôt qu'ouvrir une réponse JSON.
- **Relais** : corps limité à 10 Mo (voir « Sécurité du BFF »).
- **Lint** : une entité ou une fonctionnalité peut exposer un `server.ts` (lectures avec `next/headers`), importable comme son `index.ts` ; un composant client ne l'importe jamais.

### Questions ouvertes pour le backend
1. Valeur attendue de `termsVersion`. 2. Format du numéro Mobile Money. 3. Délai après lequel un paiement `PENDING` devient `FAILED`, et possibilité de l'annuler. 4. `redirectUrl` / `returnUrl` : comportement du fournisseur de carte. 5. Taille et formats des pièces. 6. Une inscription `DRAFT` expire-t-elle ? 7. Filtre `status` sur `GET /enrollments/{id}/payments` (pour retrouver un paiement en attente sans lire les 50 derniers).

### Écarts avec les maquettes
Les maquettes montrent un tunnel en 6 puis 4 étapes (compte, devis, CGV, pièces, soumission ; offre, dossier, paiement, confirmation). Le tunnel suit le contrat : devis → dossier → pièces → soumission → paiement. La création de compte relève du Kernel ; il n'y a pas de page CGV (voir plus haut) ; le récapitulatif de l'offre n'a ni photo ni note (absentes du contrat du devis).

## Espace élève (prompt 8)

### Décisions
- **Périmètre** : uniquement les opérations de la liste du prompt (inscriptions, pièces, contrat, quotas, échéancier, paiements, reçu, planning, absence). Le test `tests/student-scope.test.ts` échoue si le code de l'espace élève importe une autre opération ou cite « progression du code », « radar », « éligibilité », « résultats d'examen » ou « avis d'aptitude ».
- **Notifications** : `GET /me/notifications` est MVP au contrat mais absent de la liste du prompt ; non construit (choix validé). À planifier dans un prompt dédié, avec le profil.
- **Masqué sans trace** : progression du code, radar de compétences, éligibilité à l'examen, résultats, avis. Les entrées de menu correspondantes (`theorie`, `pratique`, `resultats`) restent derrière `PHASE_FLAGS` et répondent 404.
- **Tableau de bord** (`/eleve`) : inscription active la plus récente, sinon la plus récente. Blocs : prochaine séance, minutes (code et conduite), échéancier (état « soldé / partiellement soldé » calculé depuis l'échéancier, décision 11), contrat. Un bloc sans donnée affiche un état vide ; un bloc dont la lecture échoue affiche une erreur sans masquer les autres.
- **Minutes** : jauge `<meter>` avec texte « X restantes sur Y » ; les minutes ne sont créditées qu'à l'activation, la jauge n'est donc lue que pour une inscription `ACTIVE`.
- **Planning** : lecture seule, 60 prochains jours, tri et pages faits par le serveur (`from`, `to`, `sort=startsAt`, `page`, `size`). Pas de réservation (décision 10).
- **Paiements** : solde, échéancier, historique paginé (`sort=-createdAt`), reçu pour les paiements `SUCCEEDED`. Plusieurs inscriptions : choix par `?inscription=`.
- **Absence** (`x-pending-decision`) : feature isolée `report-absence`. Le contrat ne propose aucune lecture élève d'un signalement ; l'identifiant reçu à la création est gardé dans `localStorage` (par séance) pour déposer le justificatif plus tard. Si le stockage est vidé, le dépôt n'est plus possible depuis l'interface.
- **Dossier incomplet** : le remplacement d'une pièce rejetée est possible tant que le dossier est modifiable ; la soumission reste réservée à l'inscription `DRAFT`. Le contrat ne dit pas si un dossier `SUBMITTED` + `INCOMPLETE` peut être resoumis.

### Questions ouvertes pour le backend
1. Lecture élève d'un signalement d'absence (ou exposition de `absenceReportId` sur `Lesson`). 2. Un dossier `INCOMPLETE` se resoumet-il, et par quelle opération ? 3. Délai de validité du justificatif après le signalement tardif. 4. `GET /enrollments/{id}/contract` et `/quotas` avant l'activation : réponse attendue (404, 409 ?). 5. Notifications : les introduire dans quel prompt ?

### Écarts avec les maquettes
« Ma progression 67 % » (code, conduite, créneau), « Paiement en attente de confirmation » en pastille, « Mes résultats », « Mes avis », cloche de notifications : non repris (phases suivantes, ou non calculables depuis le contrat). Le tableau de bord ne montre aucune valeur chiffrée qui ne vienne pas d'une opération MVP.

## Espace secrétaire (prompt 9)

### Décisions
- **Deux niveaux de décision** : d'abord chaque pièce (`decideEnrollmentDocument`), ensuite le dossier (`decideEnrollmentFile`). Aucun bouton « Valider » global.
- **Motifs** : obligatoire au rejet d'une pièce et pour un dossier incomplet (contrat), et pour toute décision sur un justificatif. Contrôlé à l'écran ; le serveur reste juge (`REASON_REQUIRED`).
- **Boutons affichés** : décision de pièce seulement sur une pièce `PENDING`, décision de dossier seulement sur une inscription `SUBMITTED` dont le dossier n'est ni `COMPLETE` ni `REFUSED`. Le contrat ne dit pas si une pièce déjà décidée peut être revue : à confirmer.
- **Compteurs** : `totalItems` des listes du contrat (une requête de taille 1 par état), décision 7.
- **Visionneuse** : les fichiers passent par le BFF en `octet-stream` ; le format est reconnu aux premiers octets. Seuls PDF, JPEG et PNG sont affichés (URL locale `blob:`), les autres sont téléchargeables. L'image est rendue par `<img>` (URL locale, `next/image` ne s'applique pas), d'où l'avertissement de lint.
- **Filtres** : `status` et `fileStatus` dans l'adresse, appliqués par le serveur (formulaire GET).

### Écarts avec la maquette et limites du contrat
- Colonne « Offre » : `Enrollment` ne porte pas le nom de l'offre, la catégorie de permis est affichée.
- Recherche par nom de candidat : aucun paramètre au contrat, non faite.
- Justificatif : la secrétaire n'a pas le droit de lire les séances (`getLesson`), seule la date du signalement est affichée.
- « Valider / Relancer » dans la liste : remplacés par « Voir » ; les décisions se prennent dans la fiche.

### Questions au backend
1. Une décision sur une pièce ou un dossier peut-elle être revue ? 2. Exposer le nom de l'offre et la date de la séance (absence) au secrétariat. 3. Un paramètre de recherche par nom de candidat.

## Espace gérant (prompt 10)

### Décisions
- **Planification** : seul le gérant planifie (décision 10). En cas de `SCHEDULE_CONFLICT`, les ressources occupées et les alternatives du serveur sont affichées ; choisir une alternative préremplit le formulaire, sans envoi automatique.
- **ETag** : lu côté serveur (offre, séance, véhicule), envoyé en `If-Match`. Sur 412, « Réessayer » recharge la version actuelle.
- **Recherche de créneaux** (⚠️) : lecture isolée dans `features/search-slots` ; la création d'offre (⚠️) dans `features/create-offer`.
- **Retrait d'une offre** : le contrat exige un motif, demandé dans la confirmation.
- **Menu** : entrée « Inscriptions » ajoutée (activation et moniteur référent).
- **Sans React Hook Form** : il n'est pas installé ; les formulaires gardent l'approche des lots précédents.
- **Listes de choix** (élèves actifs, moniteurs, véhicules) : 100 éléments au plus.
- **Correctif** : `REGISTRATION_ALREADY_EXISTS` parlait d'auto-école et renvoyait vers « Mes inscriptions » ; message rendu neutre, lien retiré.

### Écarts avec la maquette et limites du contrat
- « Réserver une séance » côté élève : non fait (décision 10).
- Aucune recherche de compte : l'affectation demande l'identifiant (UUID) du compte Kernel.
- Aucune liste d'indisponibilités ni de maintenances : seules celles créées pendant la visite peuvent être annulées.
- Refus d'inscription (⚠️) et modification de la fiche du site : hors des étapes demandées.

### Questions au backend
1. Comment retrouver le compte d'une personne à affecter ? 2. Lire les indisponibilités existantes. 3. Les heures des plages de disponibilité sont-elles bien à l'heure de Douala ? 4. L'ETag d'une offre change-t-il à la publication ?

## Profil, notifications, pages statiques (prompt 12)

### Décisions
- **Coordonnées de contact FICTIVES** (demande du 21/12/2026) : `src/shared/config/contact.ts`. **À remplacer avant toute mise en ligne.**
- **FAQ** : réponses rédigées à partir des règles du contrat, à faire valider.
- **Photo** : JPEG ou PNG, 5 Mo au plus, contenu vérifié avant envoi (le contrat ne fixe aucune limite).
- **E-mail et mot de passe** : non modifiables ici (décision 6).
- **Cloche** : nombre de non lues tiré de `totalItems` avec `unreadOnly=true` ; masqué si la lecture échoue.
- Lève la question « notifications » de l'espace élève.

### Limites du contrat et questions au backend
1. Aucune opération pour marquer une notification comme lue : le compteur ne baisse pas depuis le site. 2. Une notification n'a ni lien ni catégorie. 3. Limites et formats de la photo ? 4. `photoUrl` : adresse publique ou protégée par jeton ? Protégée, elle ne s'afficherait pas.

## Mode maquette (21/12/2026)

- **Nouvel ordre de priorité** (CLAUDE.md §1bis) : maquettes, charte, contrat, `ARCHITECTURE.md`, `DECISIONS.md`.
- **Deux contrats** : l'officiel reste intact ; le code est généré depuis `docs/api/drissman-openapi.maquette.yaml`. Écart avec `ARCHITECTURE.md` (ligne 10, « copie unique du contrat ») : assumé. Un test refuse toute suppression, modification ou ajout non marqué.
- **Décisions par défaut annulées** (CLAUDE.md §7) pour les éléments présents sur les maquettes : filtres de recherche (2), onglet « Offres » (3), favoris, « Contacter » et formulaire de contact (4), répartition des avis (5), et les autres éléments listés en fin de `maquettes/INDEX.md`. Rien n'est encore construit.
- **Restent valables** sauf avis contraire : la connexion par le Kernel (6), car elle relève de la sécurité, et les phases (§6).

- **Référence des écrans** (choix du demandeur) : maquettes 08, 09 et 10 ; l'accueil « / » reprend l'écran en haut à droite de la maquette 05. La recherche avec position reste sur `/sites`.
- **Photos** (choix du demandeur) : des photos peuvent être téléchargées ou générées, par exception à la règle des emplacements neutres. Photos sous licence CC BY-SA 4.0, créditées sur `/credits` et dans `public/images/showcase/CREDITS.md`. Images d'illustration : à remplacer par de vraies photos des auto-écoles.
- **Logo** : « MAN » en orange sur blanc, comme la maquette. Dessiné en image (SVG), les logos étant exemptés de la règle de contraste (WCAG 1.4.3) ; le texte courant n'est jamais en orange.
- **Filtres par défaut de l'accueil** : « 4 et plus » et « Établissement vérifié », comme sur la maquette. Les compteurs des onglets en tiennent compte.

- **Carte** : Leaflet (1.9.4) et fonds OpenStreetMap, sans clé. Le navigateur des visiteurs charge les fonds chez OpenStreetMap, qui reçoit leur adresse IP : à mentionner dans la politique de confidentialité ; les règles d'usage des tuiles publiques ne conviennent pas à un fort trafic (prévoir un fournisseur avant la mise en ligne).
- **Navigation** : « Rechercher » ouvre la recherche avec carte (`/sites`), « Auto-écoles » le marché (`/`), « Offres » l'onglet des offres. Les offres d'un site ont leur page (`/sites/{id}/offres`).
- **Avis sur la fiche** : `listSiteReviews` est marqué `SEMESTRE_2` au contrat, mais la maquette les montre ; la liste reste vide si le backend ne répond pas.

### À confirmer
1. Les maquettes montrent « Google / Facebook » et un formulaire de création de compte : à construire malgré la décision 6 ? 2. Elles montrent des écrans de phases futures : les activer ? 3. La maquette planifie-t-elle une réservation par l'élève (décision 10) à rétablir ?

## Vitrine : carte et finitions (`feat/vitrine-polish`, 21/12/2026)

### Bug de la carte
- **Cause** : `Referrer-Policy: same-origin` supprimait le `Referer` des tuiles ; OpenStreetMap répondait alors par une image « Access blocked » (code 200, aucune erreur en console). Seules les tuiles reçoivent désormais l'origine du site (`referrerPolicy` de la couche) ; la politique générale ne change pas.
- **Second défaut** : le repère choisi, agrandi avec la propriété CSS `scale`, était déplacé hors de sa position (parfois hors de la carte).
- **Affichage** : carte entière visible sur ordinateur, placée avant les résultats sur mobile, vignette sous la carte sur petit écran.
- **Secours** : tuiles indisponibles (échec ou 10 s sans réponse) ou `MAP_SERVICE_UNAVAILABLE` : liste seule et message. Une image de blocage renvoyée en code 200 ne peut pas être détectée par le navigateur.
- **Aucune clé** n'est nécessaire. Avant la mise en ligne, les serveurs publics d'OpenStreetMap restent à remplacer par un fournisseur adapté au trafic.
- **Développement** : par `127.0.0.1` ou l'adresse réseau, Next bloque ses ressources et la page reste inerte ; utiliser `localhost` (ou `allowedDevOrigins`, non ajouté).

### Finitions des pages (partie 2)
Aucun changement de parcours, de filtre, d'appel d'API ni de donnée.
- **Mobile** : en-tête sur deux rangées (menu en `--fs-caption` sous 30rem), filtres repliables sur l'accueil et la recherche (affichés sans JavaScript), titres raccourcis, carte d'identité de la fiche sous les vignettes.
- **Lisibilité** : notes et nombres d'avis au format français partout ; vue « Liste » en cartes horizontales ; point fort non répété quand un chiffre clé le dit déjà.
- **États** : message pendant la mise à jour de la recherche, rubriques vides de la fiche, page d'erreur avec titre et retour à l'accueil. Pas de `loading.tsx` : le rendu en flux cacherait les pages sans JavaScript et transformerait les 404 en 200.
- **Accessibilité** : lien « Aller au contenu », focus autour de la carte entière, colonne des critères figée dans le comparateur.
- **Référencement** : titres, descriptions et Open Graph ; images de la fiche en données structurées ; pages d'offres des sites au plan du site.
- Captures avant/après : `captures/polish-*` et `captures/carte-*`.

### À vérifier avant la mise en ligne
« Moniteurs qualifiés » (fiche) et « Auto-écoles vérifiées, suivi en temps réel, paiement sécurisé » (page des offres) sont des textes fixes repris des maquettes, affichés quelle que soit l'auto-école.

### Fonctionnalités proposées (non construites, accord attendu)
| Proposition | Intérêt | Effort | Opération absente du contrat |
|---|---|---|---|
| Appeler ou écrire sur WhatsApp depuis la fiche | Contacter l'auto-école sans chercher le numéro | faible | aucune (`PublicSite.phone`) |
| « Itinéraire » vers le site | Savoir comment s'y rendre | faible | aucune (lien vers un service de cartes) |
| Survol d'un résultat : repère mis en évidence | Relier la liste et la carte | faible | aucune |
| Différences mises en évidence dans le comparateur | Choisir plus vite | faible | aucune |
| Bouton « Souscrire » fixé en bas sur mobile (détail d'offre) | Agir sans remonter la page | faible | aucune |
| Filtres actifs en étiquettes à retirer | Voir pourquoi la liste est courte | faible | aucune |
| Recherche par nom d'auto-école | Retrouver un établissement connu | moyen | paramètre `q` sur `GET /public/sites` |
| Favoris | Reprendre sa comparaison plus tard | moyen | `GET/PUT/DELETE /me/favorites` (ou navigateur seul, sans opération) |

## Tunnel de souscription en six étapes (`feat/maquette-tunnel`, 21/12/2026)
- Étapes des maquettes 03 et 09 : Offre, Compte, Devis, CGV, Pièces, Soumission. « Offre » et « Compte » sont acquises à l'arrivée (offre choisie, connexion par le Kernel).
- `/souscrire/{offerId}` porte le devis ; `/souscrire/dossier/{id}?etape=cgv|pieces|soumission` la suite. Le suivi d'un brouillon renvoie dans le tunnel ; après la soumission, on arrive sur le suivi pour payer.
- Aucune opération ajoutée. **Écart** : le contrat n'a pas de document « CGV » ; l'étape affiche les conditions d'annulation et de remboursement de l'offre, acceptées à la soumission (`termsVersion` = version de l'offre).
- L'étape « CGV » précède le dépôt des pièces, et le dossier est créé à la fin du devis : les pièces ne peuvent être déposées que sur un dossier existant.
- Captures : `captures/tunnel-*`.

## Espace élève d'après les maquettes (`feat/maquette-eleve`, 21/12/2026)
- Maquettes 02, 03 et 09. Coque commune à tous les espaces : logo, icônes, « Tableau de bord », « Aide / FAQ ».
- Tableau de bord : bandeau, quatre repères, anneau des heures effectuées, radar des compétences, échéancier avec « Payer maintenant ». Suivi : parcours en quatre étapes et progression globale.
- Phases : en mode maquette, le radar (`listEvaluations`, APRES_MVP) et l'étape « Prêt pour l'examen » (`getExamEligibility`, SEMESTRE_2) sont affichés. Ces opérations sont au contrat officiel.
- La progression se calcule depuis les minutes effectuées sur les minutes achetées (quotas), sans opération nouvelle.
- Non repris : barre de recherche de l'en-tête (aucune recherche globale au contrat), pages « Mes résultats » et « Mes avis » (menu présent sur la maquette 03, aucun écran dessiné), photo d'une personne (remplacée par une photo de voiture et la ville).

## Espace secrétaire d'après les maquettes (`feat/maquette-secretaire`, 21/12/2026)
- Maquettes 02, 03 et 08 : accueil avec repères et derniers dossiers ; liste avec recherche, onglets à compteurs et tableau ; fiche avec la décision à côté des pièces.
- Ajouts au contrat de travail : paramètre `q` et champ `Enrollment.offerName` (voir `API-DEMANDES.md`).
- **Écart voulu** : pas de « Valider / Rejeter » dans la liste (maquette 02). La décision se prend pièce par pièce, dans la fiche.
- Non repris : entrées « Pièces », « Paiements », « Rapports », « Messages », « Élèves », « Supports » du menu (aucune opération pour le secrétaire, aucun écran dessiné).

## Espace gérant d'après les maquettes (`feat/maquette-gerant`, 21/12/2026)
- Maquettes 02, 03 et 08 : accueil avec encaissements, impayés, courbe des six derniers mois, planning du jour et flotte ; nouvelle page « Finances ».
- Opérations du contrat officiel en phase APRES_MVP, affichées en mode maquette : `getSiteDashboard`, `listSitePayments`, `listSiteReceivables`. L'entrée « Créances » devient « Finances ».
- La courbe fait un appel `getSiteDashboard` par mois : le contrat ne donne pas de série. **Question au backend** : une série mensuelle en un appel.
- Le contrat ne dit pas si un véhicule est actif ou en maintenance : l'accueil donne le nombre total, pas « 12 / 15 ».
- Non repris : « Examens » (semestre 2, aucun écran dessiné), « Maintenance », « Rapports » et « Messages » (aucun écran dessiné).

## Espace moniteur d'après les maquettes (`feat/maquette-moniteur`, 21/12/2026)
- Maquettes 02 et 03 : accueil, planning à la semaine, séance (démarrer, terminer, absence, notes), quotas des élèves.
- Opérations du contrat officiel en phase APRES_MVP, affichées en mode maquette : `startLesson`, `completeLesson`, `declareNoShow`, `createEvaluation`, `listEvaluations`. La décision 8 est donc annulée pour le démarrage et les notes.
- Notes aux barèmes du contrat (véhicule /5, circulation /8, créneau /7), et non « /5 » partout ou en étoiles comme sur les maquettes.
- « Élèves à encadrer » et la page des quotas se déduisent des séances à venir : le contrat n'a pas de liste des élèves d'un moniteur. **Question au backend.**
- Non repris : « Taux de réussite » (aucune opération), « Avis d’aptitude » (écran non dessiné), « Messagerie ».

## Espaces super-gérant et super-administrateur d'après les maquettes (`feat/maquette-reseau-admin`, 21/12/2026)
- Super-gérant : tableau de bord du réseau, sites (ajout), personnel par site (le super-gérant nomme aussi les gérants).
- Super-administrateur : supervision, demandes d'intégration (pièces, décision motivée), utilisateurs (rôles de plateforme), modération des avis signalés, commissions (barèmes et liste).
- Opérations hors MVP affichées en mode maquette : `getOrganizationDashboard`, `getPlatformDashboard`, commissions (APRES_MVP), modération des avis (SEMESTRE_2).
- La répartition par ville est calculée à partir des inscriptions actives des sites du tableau de bord.
- Non repris : « Flotte globale » et « Examens » (SEMESTRE_2), « Statistiques » et « Paramètres » (aucune opération), « Importer les résultats » (sessions d'examen non construites).
- **Question au backend** : `listRoleAssignments` ne renvoie que l'identifiant du compte, pas le nom de la personne ; l'interface en affiche les 8 premiers caractères.

## Inscription d'une auto-école d'après les maquettes (`feat/maquette-inscription-ecole`, 21/12/2026)
- Parcours en quatre étapes (maquettes 02, 03, 08) : `/inscription-auto-ecole` (forfaits), `…/forfait/{code}` (informations, session exigée), `…/demande/{id}` (pièces puis suivi).
- Forfaits : la décision par défaut 1 (étape désactivée) est annulée en mode maquette. Ils viennent d'une opération ajoutée au contrat de travail ; **aucun paiement de forfait n'est demandé** (non dessiné, aucune opération).
- « Vérifiée sous 24 h » (maquettes) : délai non repris, faute de règle connue.
- La confirmation ne promet pas d'e-mail de validation (aucune opération connue).
- **Questions au backend** : au contrat officiel, `uploadOrganizationDocument`, `listOrganizationDocuments` et `getOrganization` sont réservés au super-gérant, rôle que le demandeur n'obtient qu'après approbation. Le demandeur doit pouvoir déposer et relire ses pièces. Quelles pièces sont exigées ?

## Profil, notifications, connexion, contact et FAQ d'après les maquettes (`feat/maquette-pages-communes`, 21/12/2026)
- Contact : la décision par défaut 4 est annulée en mode maquette ; formulaire avec une opération ajoutée au contrat de travail. **Le backend doit limiter le débit** (formulaire public).
- Notifications : « Tout marquer comme lu » (opération ajoutée). L'onglet « Importance » n'est pas repris : une notification n'a pas de niveau au contrat.
- Connexion : **le formulaire e-mail et mot de passe et les boutons Google et Facebook des maquettes ne sont pas repris.** La connexion est déléguée au service de connexion (SSO) ; Drissman ne voit jamais un mot de passe.
- Contact : pas d'icônes de réseaux sociaux, faute de comptes réels. Coordonnées toujours fictives.
- FAQ : réponses rédigées à partir du contrat, à faire valider avant mise en ligne.

## Durcissement de la sécurité (`fix/security-hardening`, 21/12/2026, demande explicite)
- **Relais du Kernel** (`src/kernel/server/kernelProxy.ts`, fichier du squelette, modifié à la demande) : fermé par défaut ; ne relaie plus `Authorization`, organisation, agence ni tenant du navigateur ; écritures limitées à la même origine ; `Set-Cookie` retiré. **Quand le Kernel sera activé**, déclarer les préfixes et revoir avec l'équipe Core les en-têtes à relayer.
- **En-têtes** : politique de sécurité du contenu, HSTS, Permissions-Policy. `script-src` garde `'unsafe-inline'` (Next en a besoin sans nonce) : protection partielle contre l'injection de script.
- **Débit** : 5 écritures publiques par minute et par adresse, 60 au total, en mémoire et par instance. La limite de référence reste à poser sur le serveur frontal et le backend.
- **Faux fournisseur de connexion** : refusé en production sauf `ALLOW_FAKE_AUTH=true` (tests e2e).
- **Reste ouvert** : la déconnexion n'efface que le cookie ; révoquer le jeton exige une opération du Kernel, inconnue à ce jour.

## Refonte de l'en-tête, de l'accueil et du pied de page (`feat/landing-refonte`, 29/12/2026, demande explicite)
Cette demande **remplace la maquette 05** pour l'accueil et l'en-tête de la vitrine.
- **En-tête** : « Auto-écoles », « Rechercher » (texte, plus d'icône de loupe), « À propos », puis « Se connecter » et « S'inscrire » (ou « Mon espace » une fois connecté). Retirés : menu « Pour les auto-écoles » (repris dans le pied de page), cloche, icône de profil. Les notifications restent dans les espaces connectés.
- **« S'inscrire »** mène à `/login` comme « Se connecter » : la création de compte appartient au service de connexion (Kernel). Si le Kernel propose une adresse d'inscription distincte, la brancher ici.
- **Accueil** `/` : photos qui défilent (5 photos, 6 s, pause au survol et au focus, bouton Pause, arrêt si le visiteur demande moins d'animations), slogan « Votre permis, sans détour. », trois auto-écoles, « Comment ça marche », les permis, appel aux auto-écoles. Plus aucun filtre sous l'image.
- **Liste des auto-écoles** `/auto-ecoles` (ancien accueil) : filtre par **ville et par permis** seulement, onglet « Offres ». Les filtres de note, « vérifié » et « paiement échelonné » ne sont plus proposés ici : la recherche détaillée est sur la carte (`/sites`). Les valeurs par défaut de la maquette (note 4+, vérifié) sont supprimées : la liste affiche toutes les auto-écoles.
- **Carte** : la vue reste cadrée sur la zone où se trouvent les auto-écoles (déplacement et zoom arrière limités). **Le « service cartographique du Kernel » n'a pas de contrat connu** : la carte utilise toujours OpenStreetMap, et la recherche autour d'un point passe par `GET /public/sites` (le contrat prévoit déjà `MAP_SERVICE_UNAVAILABLE`). À confirmer avec l'équipe Core.
- **Fiche d'une auto-école** : présentation complète, « Voir les offres » et « Souscrire à une offre » (souscrire, pas créer un compte).
- **Photos** : les photos de villes (monument, immeubles) sont retirées. Six photos de formation à la conduite de Wikimedia Commons (crédits sur `/credits`), **non prises au Cameroun** : à remplacer par de vraies photos. Une septième, un simulateur pour enfants dans un parc de loisirs, a été écartée.
- **Slogan** : proposition à valider. Je n'ai pas pu consulter la page d'accueil de référence citée dans la demande.
- **Pied de page** : quatre colonnes (présentation, plateforme, auto-écoles, aide) et une ligne de droits. Pas de réseaux sociaux ni de pages légales : aucun compte ni texte n'existe encore.
- **« À propos »** `/a-propos` : texte sans chiffre ni promesse non vérifiable, à faire valider.

## Données de démonstration partagées (lot 1, 30/12/2026, demande explicite)
Le faux backend lit et écrit une seule source de données, commune à tous les profils. Le contrat officiel, le client généré et l'architecture ne changent pas.
- **En mémoire seulement** : rien n'est écrit sur le disque. La remise à zéro se fait depuis la page de choix du profil. Les tests gardent des données séparées (`FAKE_DEMO_MODE=isolated`).
- **Droits** : le rôle vient de `x-actors` du contrat (403), puis le périmètre est vérifié (404, sans révéler que la donnée existe). **Exception** : le demandeur d'une auto-école lit sa demande et dépose ses pièces avant l'approbation, ce que le contrat réserve au super-gérant (question déjà posée au backend).
- **Planning** : conflits d'élève, de moniteur et de véhicule, avec les maintenances et les absences. Hors des plages d'un moniteur, un créneau n'est jamais proposé, mais une saisie du gérant est acceptée. **Question au backend** : les disponibilités de l'élève n'existent pas au contrat.
- **Conflit** : l'écran dit « indisponible », car la réponse ne distingue pas une séance d'une maintenance.
- **Révocation** : le bouton « Révoquer » est retiré chez le gérant, le contrat la réservant au super-gérant.
- **Activation** : dossier complet, première échéance encaissée (RM-GER-002), une seule inscription active par permis (RM-005).
- **Totaux** : calculés depuis les paiements, les inscriptions et les séances. Net = brut moins la commission. **Hypothèse** : hors taxes = montant ÷ 1,1925 ; le contrat dit la règle de taxe « non définie ». **Question au backend.**
- **Commissions** : barème en vigueur le jour du paiement ; un nouveau barème doit être futur et ne change pas le passé (RM-SADM-002).
- **Taux de réussite du réseau** : retiré, faute de résultats d'examen dans les données (le champ est facultatif au contrat).
- **Approbation d'une auto-école** : le demandeur devient super-gérant (contrat, `createOrganization`). La **suspension** ne retire l'auto-école que de la vitrine ; ses effets sur les inscriptions en cours ne sont pas précisés. **Question au backend.**
- **Notifications** : imposées pour une pièce rejetée, un dossier complet et une absence constatée ; ajoutées pour les autres passages d'un profil à l'autre (paiement, activation, séances, notes, justificatifs, demandes d'auto-école). À valider.
- **Fichiers** : le contenu déposé n'est pas conservé, un PDF d'exemple le remplace à la lecture.

## Socle et corrections simples (lot 2, 31/12/2026, demande explicite)
Référence fonctionnelle : `ARBITRAGES-FONCTIONNELS.pdf` (v1.1), qui prévaut sur les notes plus anciennes de ce fichier.
- **Contrat de travail** : il peut désormais s'écarter de l'officiel, si l'écart est marqué `x-maquette-changed` avec la référence de l'arbitrage. Le contrat officiel reste intact.
- **Affichage écran par écran** : `enabled` dans `navigation.ts` remplace `PHASE_FLAGS`. Un test refuse une entrée active sans page.
- **Notes** : barème 6 / 8 / 6, saisie pendant la séance, seuil sur le total de 12/20 sans minimum par axe. **Remplace** la note « barèmes du contrat (véhicule /5, circulation /8, créneau /7) » de l'espace moniteur. Après la clôture, la saisie reste possible : question ouverte (N-08).
- **« Suivi des paiements »** remplace « Finances » ; l'indicateur « Encaissements du mois » est supprimé. L'adresse reste `/gerant/finances`. Brut, net et « Impayés » sont inchangés : ils dépendent de P-10 et du lot 4.
- **Compte « Gérant et moniteur »** supprimé. Le frontend sait toujours afficher plusieurs espaces, car le contrat permet plusieurs rôles.
- **Administrateur** : « Inscriptions actives » est retiré et « Volume encaissé » devient « Paiements des élèves ce mois » (revue du frontend, 9.1).
- **Filtres** : un choix fait pendant un chargement n'est plus perdu, sur la liste comme sur la carte.

## Sites, personnel, véhicules et moniteurs (lot 3, 31/12/2026, demande explicite)
Applique les décisions 1, 4 et 9 de `ARBITRAGES-FONCTIONNELS.pdf` (v1.1).
- **Personnel** : seul le super-gérant affecte et révoque. Un moniteur n'a qu'une affectation active ; le changer de site demande une révocation puis une affectation. Les séances déjà planifiées avec l'ancien site **ne sont pas modifiées** : aucune règle ne dit quoi en faire.
- **Moniteur permanent** : supprimé (contrat, écran, droits, notification « Nouvel élève »). Un moniteur lit le dossier et les heures d'un élève parce qu'il a une séance avec lui.
- **« Mes élèves »** remplace « Quotas des élèves » (même adresse, `/moniteur/quotas`). Toutes les séances comptent, **y compris annulées**, comme pour les droits d'accès.
- **Véhicules** : le super-gérant ajoute et modifie ; le gérant déclare et annule les indisponibilités. Le super-gérant les consulte sans les déclarer. Transfert et désactivation : **non faits, P-15 sans réponse**.
- **État d'un véhicule** : déduit de ses indisponibilités, car le contrat n'a pas de champ d'état.
- **Fiche du site** : le gérant modifie adresse, contacts et horaires (GER-001) ; le nom, seulement le super-gérant (SG-002). C'est l'écran qui fait cette différence : le contrat ouvre `updateSite` aux deux rôles sans distinguer les champs. **Question au backend.** Le repère de la carte ne suit pas l'adresse. Un e-mail enregistré ne peut pas être effacé (contrat).
- **Fiche détaillée d'un site** : les disponibilités des moniteurs n'y sont pas (`getInstructorAvailability` n'est pas ouvert au super-gérant), ni le nombre d'élèves par offre (aucune donnée au contrat).
- **Un gérant, un seul site** (CDC 3.2.5) : non imposé, car absent des décisions validées. À confirmer.
- **Contrôle du contrat** : une marque `x-maquette-changed` peut viser un seul champ d'un schéma (`properties/instructor`), pour ne pas masquer d'autres écarts.

## Offres, dossiers et suivi des paiements (lot 4, 31/12/2026, demande explicite)
Applique les décisions 3 et 8 de `ARBITRAGES-FONCTIONNELS.pdf` (v1.1) et la règle « inscription refusée conduit au remboursement ». **Remplace** la mention « « Impayés » inchangés » du lot 2.
- **Prix** : total = formation + frais d'examen, calculé par le serveur. L'écran l'affiche sans le rendre modifiable, et un total envoyé par le navigateur est ignoré. Le contrat d'un élève garde les prix du jour de sa souscription.
- **Montants de démonstration** : les frais d'examen (A 20 000, B 25 000, C 50 000 FCFA) sont fictifs.
- **Brut, net et courbe des encaissements** : inchangés, P-10 sans réponse. Le paiement d'un élève refusé y reste compté.
- **Refus** : le gérant refuse une inscription soumise, avec un motif que l'élève lit. Le motif est enregistré dans `fileDecisionReason`, faute de champ dédié. **Question au backend.**
- **Remboursement après refus** : **hypothèse**, une demande par paiement confirmé, pour son montant entier, à l'état « Demandé ». Un paiement confirmé après le refus en ouvre une aussi. Décision et versement au lot 10 (N-09) ; commission : P-16.
- **« En attente » et « En cours d'examen »** : **hypothèse**, l'examen commence à la première décision sur une pièce. Les brouillons ne comptent pas dans « En attente ».
- **Pièces exigées** : l'administrateur publie une liste par permis, à une date égale ou postérieure au jour même. Elle vaut pour les dossiers créés ensuite ; les autres gardent la leur. Une offre peut seulement ajouter « Autre pièce », que le contrat ne permet pas de nommer. **Question au backend.**
- **Pièce expirée** : un dossier qui en contient une ne peut pas être déclaré complet.

## Séances, absences et disponibilités (lot 5, 02/01/2027, demande explicite)
Applique les décisions 1, 5 et 6 de `ARBITRAGES-FONCTIONNELS.pdf` (v1.1) et les réponses du 2 janvier 2027 à P-01, P-02 et P-11 à P-14. **Remplace** les notes antérieures sur les justificatifs examinés par le secrétariat, le signalement gardé dans `localStorage` et les disponibilités saisies par le gérant.
- **Absence d'un élève** : la retenue de l'offre (`lateCancellationDeductionPercent`) s'applique toujours au signalement. Les heures reviennent seules si l'élève a prévenu au moins 24 h avant **et** dépose un justificatif dans les 48 h. Moins de 24 h : rien d'automatique, même avec un justificatif. Absence constatée par le moniteur : séance retenue en entier.
- **Personne ne valide un justificatif** : toute pièce déposée dans les délais compte. Le secrétaire n'a plus aucun accès aux absences.
- **Geste du gérant** : il rend toutes les minutes encore retenues pour une séance, une seule fois, avec un motif que l'élève lit. Il vaut aussi sans justificatif et pour une absence constatée.
- **Moniteur** : il voit l'absence, sa date et « Justificatif fourni ». Ni l'explication, ni la pièce, ni le motif d'une annulation ne lui sont envoyés.
- **Annulation par le gérant** : l'origine est obligatoire, sans valeur par défaut. Auto-école : rien n'est retenu. Élève : **hypothèse**, mêmes règles que si l'élève avait signalé son absence, justificatif compris.
- **Absence d'un moniteur** : demande sur une période, sans effet tant qu'elle attend (avertissement seulement). Acceptée, elle bloque les nouvelles séances ; les séances touchées restent planifiées et « à réorganiser ». Message du gérant facultatif : **hypothèse**, le refus sans motif est permis. Une absence déclarée par le gérant prend effet tout de suite ; annulée, elle reste dans l'historique.
- **Plages habituelles** : le moniteur et l'élève saisissent chacun les leurs. **Hypothèse** : le dimanche ne figure pas dans les plages du moniteur, puisqu'il n'est jamais proposé ; l'élève peut l'indiquer. Un élève sans plage est disponible.
- **Avertissements** : dimanche, hors des plages de l'élève ou du moniteur, demande d'absence en attente. Ils demandent une deuxième validation et n'empêchent rien. Si la vérification échoue, rien n'est planifié. L'élève est prévenu d'une séance hors de ses plages.
- **Séances passées** : douze derniers mois.
- **Super-gérant** : son accès aux disponibilités des moniteurs n'est pas arbitré, rien n'a été développé.
