# DRISSMAN – frontend

Plateforme multi-auto-écoles du Cameroun : vitrine publique pour comparer les auto-écoles et souscrire une offre, puis espaces connectés pour l'élève, le secrétaire, le gérant, le moniteur, le super-gérant et le super-administrateur.

Ce dépôt contient **uniquement le frontend** (Next.js). Le backend Drissman (Spring Boot) et le Kernel Yowyob (identité, connexion) sont gérés par d'autres équipes.

> **État en une phrase** : toutes les maquettes sont construites et testées, mais **rien n'est branché sur un vrai backend ni sur le vrai Kernel**. Tout ce qui est visible tourne sur des faux serveurs écrits pour ce projet (voir [Ce qui est simulé](#ce-qui-est-simulé)).

## Sommaire

1. [Démarrer](#démarrer)
2. [Ce qui est fait](#ce-qui-est-fait)
3. [Le contrat d'API](#le-contrat-dapi)
4. [Le faux Kernel et les faux backends](#le-faux-kernel-et-les-faux-backends)
5. [Ce qui est simulé](#ce-qui-est-simulé)
6. [Ce que les autres équipes doivent faire ou corriger](#ce-que-les-autres-équipes-doivent-faire-ou-corriger)
7. [Ce qui reste à faire côté frontend](#ce-qui-reste-à-faire-côté-frontend)
8. [Architecture](#architecture)
9. [Sécurité](#sécurité)
10. [Qualité et vérification automatique](#qualité-et-vérification-automatique)
11. [Documentation du dépôt](#documentation-du-dépôt)
12. [Production Yowyob](#production-yowyob)

---

## Démarrer

Ces étapes ont été **testées sur un clone neuf** du dépôt (installation depuis zéro, faux Kernel, pages publiques et page de connexion).

### 1. Ce qu'il faut installer
- **Git**
- **Node.js 22** (au minimum 22.18). Le fichier `.nvmrc` fixe la version : avec [nvm](https://github.com/nvm-sh/nvm), `nvm install && nvm use` suffit.
- Aucune base de données, aucun Docker, aucune clé, aucun compte : tout tourne avec des données fictives.

Vérifier : `node -v` doit afficher `v22.x`.

### 2. Récupérer le code
Le dépôt contient un sous-dossier : **il faut y entrer après le clone**.

```bash
git clone https://github.com/Iness-adr/DrissmanFrontend.git
cd DrissmanFrontend/frontenddrissman
git checkout fix/security-hardening   # la branche qui contient tout le travail
```

> Tant que le travail n'est pas fusionné dans la branche principale, `git checkout fix/security-hardening` est nécessaire : sans lui, on obtient la version vide d'origine. Une fois fusionné, cette ligne disparaît.

### 3. Installer les dépendances
```bash
npm ci
```
(2 à 3 minutes la première fois.)

### 4. Créer sa configuration locale
```bash
cp .env.example .env.local
```
Puis **ouvrir `.env.local`** et renseigner ces quatre lignes (elles sont vides dans le modèle) :

```bash
AUTH_PROVIDER=fake
FAKE_KERNEL_URL=http://127.0.0.1:8080
DRISSMAN_API_URL=http://127.0.0.1:8080
APP_BASE_URL=http://localhost:3000
```

Laisser `KERNEL_API_KEY=` et `KERNEL_ALLOWED_PATH_PREFIXES=` **vides**. Le fichier `.env.local` n'est jamais envoyé sur GitHub.

### 5. Lancer (deux terminaux, dans `frontenddrissman/`)

| Terminal 1 : faux Kernel et faux backend | Terminal 2 : le site |
|---|---|
| `npm run fake-kernel` | `npm run dev` |

Attendre « Faux Kernel sur http://127.0.0.1:8080 » dans le premier, « Ready » dans le second.

### 6. Ouvrir le site
Aller sur **http://localhost:3000**. La vitrine est publique : on la voit sans se connecter.

Pour entrer dans un espace, cliquer sur « Se connecter » : la page du faux Kernel propose un bouton par profil.

| Bouton | Espace ouvert |
|---|---|
| Élève | `/eleve` |
| Secrétaire | `/secretaire` |
| Gérant (deux sites) | `/gerant` |
| Moniteur | `/moniteur` |
| Super-gérant | `/super-gerant` |
| Super-administrateur | `/admin` |

Chaque connexion repart de données vierges (l'état est en mémoire).

### Si ça ne marche pas
| Symptôme | Cause et remède |
|---|---|
| La page de connexion dit que la connexion n'est pas configurée | les quatre lignes de l'étape 4 sont absentes ou `npm run dev` n'a pas été relancé après les avoir ajoutées |
| « Variables d'environnement serveur invalides » | `.env.local` absent : refaire `cp .env.example .env.local` |
| Les pages s'ouvrent mais restent vides, ou erreur au clic sur « Se connecter » | le terminal 1 (`npm run fake-kernel`) n'est pas lancé |
| `EADDRINUSE` (port déjà pris) | un autre programme utilise 3000 ou 8080 : l'arrêter, ou changer le port et reporter l'adresse dans `.env.local` (`FAKE_KERNEL_PORT=8081 npm run fake-kernel`, puis `…:8081` aux deux lignes concernées ; `npx next dev -p 3001`, puis `APP_BASE_URL=http://localhost:3001`) |
| Erreur de version de Node | `node -v` doit afficher 22.18 ou plus |
| La première ouverture d'une page est lente | normal en développement : Next compile chaque page à la demande |
| Les cartes n'affichent pas de fond | la carte charge ses fonds chez OpenStreetMap : il faut une connexion Internet |

> Les photos sont dans le dépôt (`public/images/showcase`), elles ne demandent aucun téléchargement.

### Vérifier que tout est sain (facultatif)
```bash
npx playwright install chromium   # une seule fois
npm run verify                    # lint, types, tests, build, tests de bout en bout (environ 5 minutes)
```
Arrêter d'abord tout programme qui utilise les ports 3000 et 8080 : les tests lancent leurs propres serveurs.

### Commandes
| Usage | Commande |
|---|---|
| Développement | `npm run dev` |
| Faux Kernel et faux backend | `npm run fake-kernel` |
| Lint (frontières d'architecture incluses) | `npm run lint` |
| Types | `npm run typecheck` |
| Tests unitaires | `npm test` |
| Tests de bout en bout | `npm run e2e` |
| Build | `npm run build` |
| Dossier généré inchangé | `npm run check:generated` |
| Régénérer le client d'API | `npm run generate:api` |
| **Tout enchaîner** | `npm run verify` |

---

## Ce qui est fait

Les écrans reprennent les maquettes de `docs/maquettes/` (index : `docs/maquettes/INDEX.md`). Les écarts assumés sont dans `docs/MAQUETTE-ECARTS.md` et `docs/DECISIONS.md`.

### Vitrine publique (rendu serveur, SEO)
- **En-tête** : « Auto-écoles », « Rechercher », « À propos », « Se connecter » et « S'inscrire ».
- **Accueil** `/` : photos de formation qui défilent, slogan, auto-écoles à découvrir, parcours en trois étapes, permis, appel aux auto-écoles. Aucune recherche sur cette page.
- **Liste des auto-écoles** `/auto-ecoles` : filtre par ville et par permis, onglet « Offres ».
- **Recherche avec carte** `/sites` : position et rayon, catégories de permis, prix, tri ; carte Leaflet avec fonds OpenStreetMap (sans clé), cadrée sur la zone des auto-écoles.
- **Fiche d'une auto-école** : galerie, présentation, chiffres clés, avis (note et répartition), équipe, véhicules, FAQ, puis « Voir les offres » et « Souscrire à une offre ».
- **Offres** d'une auto-école, **détail d'offre**, **comparateur** (`/comparateur`).
- **Tunnel de souscription en six étapes** `/souscrire/…` : offre, compte, devis, conditions, pièces, soumission, puis paiement (Mobile Money / carte) et reçu.
- **Pages** : À propos, FAQ par thèmes, contact (formulaire), crédits des photos, `robots` et `sitemap`.
- **Pied de page** en quatre colonnes.
- **Inscription d'une auto-école** `/inscription-auto-ecole` : forfaits, informations, pièces, suivi de la demande.

### Espaces connectés
| Espace | Contenu |
|---|---|
| **Élève** `/eleve` | tableau de bord (heures effectuées, compétences, échéancier), suivi du dossier et des pièces (remplacement d'une pièce refusée), contrat, quotas en minutes, historique des paiements (référence, rapprochement, remboursement demandé) et reçus, planning en lecture (à venir et passé), signalement d'absence avec justificatif et heures rendues, plages habituelles |
| **Secrétaire** `/secretaire` | repères, liste des dossiers (recherche, onglets à compteurs, tri par ancienneté), fiche avec décision pièce par pièce, décision sur le dossier, activation de l'inscription |
| **Gérant** `/gerant` | courbe des paiements sur six mois, élèves non soldés, planning, flotte, offres (création, modification, publication, pièces demandées), validation ou refus d'une inscription, fiche du site (adresse, contacts, horaires), occupation et indisponibilités des véhicules, équipe du site, absences (demandes des moniteurs, absences des élèves, heures rendues), suivi des paiements (solde par élève, historique, échéances) |
| **Moniteur** `/moniteur` | accueil, planning à la semaine, séance (démarrer, terminer, absence), notes sur 6, 8 et 6, ses élèves et leurs heures, ses plages habituelles et ses demandes d'absence, son site et ses permis enseignés |
| **Super-gérant** `/super-gerant` | tableau de bord du réseau, sites (ajout, fiche détaillée), personnel de tout le réseau (affectation, révocation), flotte (ajout, modification) |
| **Super-administrateur** `/admin` | supervision, demandes d'intégration des auto-écoles (décision motivée), utilisateurs et rôles de plateforme, pièces exigées par permis, modération des avis, commissions |
| **Commun** | profil et photo, notifications (« tout marquer comme lu »), connexion, déconnexion, choix du site actif |

### Socle technique
- Couche d'API **générée** depuis le contrat, avec erreurs normalisées (`application/problem+json`), `Idempotency-Key`, `If-Match` / ETag, pagination serveur, montants en XAF entiers, heures affichées à Douala.
- **BFF** : le navigateur ne voit jamais un jeton ni une clé. Jetons dans des cookies `HttpOnly` + `Secure` + `SameSite`, relayés au backend en `Authorization: Bearer`.
- Session, menu et actions déduits de `GET /me/context` ; aucune règle de droit codée en dur.
- Charte graphique appliquée par variables CSS (`src/theme/drissman-theme.css`), composants partagés, galerie `/dev/ui` (404 en production).
- Accessibilité contrôlée par axe (WCAG 2.2 AA) dans les tests de bout en bout.

---

## Le contrat d'API

Il y a **deux fichiers**, dans `docs/api/` :

| Fichier | Rôle |
|---|---|
| `drissman-openapi.yaml` | **Contrat officiel** publié par l'équipe backend (version 1.0.0-rc.1, 164 opérations). **Ne jamais le modifier.** |
| `drissman-openapi.maquette.yaml` | **Contrat de travail** : copie de l'officiel, **les ajouts nécessaires** aux maquettes et aux arbitrages, et les écarts arbitrés (184 opérations). Le code est généré depuis celui-ci. |
| `drissman-endpoints.md` | Résumé lisible des endpoints |

Règles :
- Ce qui vient de l'officiel ne change que si un arbitrage validé l'impose : l'écart porte alors `x-maquette-changed` et une référence C-xx décrite dans `docs/API-DEMANDES.md` (un test, `tests/maquette-contract.test.ts`, le vérifie).
- Chaque ajout porte le commentaire `# AJOUT MAQUETTE : <écran> – <raison>` et la propriété `x-maquette-added: true`.
- Dans le code, tout appel à une opération ajoutée porte `// maquette-only : absent du contrat officiel`.
- Le client est généré par `npm run generate:api` dans `src/shared/api/generated` (**ne jamais l'éditer à la main** ; `npm run check:generated` détecte toute dérive).
- Le mode d'emploi du client est dans `docs/API-USAGE.md`.

### Les 22 opérations ajoutées au contrat officiel

| Opération | Écran | Rôle |
|---|---|---|
| `GET /public/offers` (`listPublicOffers`) | accueil | onglet « Offres » toutes auto-écoles confondues |
| `GET /public/locations` (`listPublicLocations`) | accueil | listes « Ville » et « Quartier » |
| `GET /public/organization-plans` (`listOrganizationPlans`) | inscription d'une auto-école | forfaits Essentiel, Pro, Réseau |
| `GET /me/organizations` (`listMyOrganizations`) | suivi de demande | le demandeur n'est pas encore super-gérant |
| `POST /public/contact-messages` (`createContactMessage`) | contact | formulaire public |
| `POST /me/notifications/read-all` (`markAllNotificationsRead`) | notifications | « tout marquer comme lu » |
| `GET /me/students` (`listMyStudents`) | élèves du moniteur | liste déduite de ses séances |
| `GET /organizations/{organizationId}/vehicles` (`listOrganizationVehicles`) | flotte du super-gérant | véhicules de tous les sites |
| `GET /vehicles/{vehicleId}/unavailabilities` (`listVehicleUnavailabilities`) | page d'un véhicule | indisponibilités, pour les voir et les annuler |
| `GET /sites/{siteId}/balances` (`listSiteBalances`) | suivi des paiements du gérant | solde de chaque élève |
| `GET` et `PUT /me/availability` (`getMyAvailability`, `setMyAvailability`) | disponibilités de l'élève | ses plages habituelles |
| `GET /enrollments/{enrollmentId}/availability` (`getStudentAvailability`) | inscription, côté gérant | plages de l'élève |
| `GET /sites/{siteId}/planning-warnings` (`getPlanningWarnings`) | planifier, replanifier | avertissements avant de planifier |
| `GET /lessons/{lessonId}/absence` (`getLessonAbsence`) | séance de l'élève, du gérant | relire l'absence signalée |
| `POST /absence-reports/{absenceReportId}/restitution` (`restoreAbsenceMinutes`) | absences, côté gérant | rendre les heures, avec un motif |
| `GET` et `POST /me/absence-requests` (`listMyAbsenceRequests`, `requestInstructorAbsence`) | disponibilités du moniteur | demander une absence et suivre la réponse |
| `GET /sites/{siteId}/instructor-absences` (`listInstructorAbsences`) | absences, côté gérant | demandes et historique |
| `POST /instructor-absences/{instructorAbsenceId}/decisions` (`decideInstructorAbsence`) | absences, côté gérant | accepter ou refuser |
| `POST …/documents` et `GET …/document` (`uploadInstructorJustification`, `downloadInstructorJustification`) | moniteur, gérant | justificatif du moniteur |

Opérations retirées : `PUT /enrollments/{enrollmentId}/instructor` (`assignInstructor`), un élève n'ayant plus de moniteur permanent ; `POST /absence-reports/{absenceReportId}/decisions` (`decideAbsence`), personne ne validant un justificatif.

### Paramètres et champs ajoutés
Filtres de `GET /public/sites` (`minRating`, `verified`, `installments`, `maxPrice`, `openNow`, `licenceCategories`, nouveaux tris) ; champs de `PublicSiteSummary` / `PublicSite` / `PublicOffer` (photos, description, prix de départ, répartition des avis, équipe, véhicules, FAQ…) ; `q` sur `GET /sites/{siteId}/enrollments` ; `Enrollment.offerName` ; `OrganizationCreate.planCode` ; élève, offre, rang du versement et remboursement sur `Payment` ; `Contract.trainingPrice` ; élèves non soldés et reste à payer sur `SiteDashboard` ; origine de l'annulation, date d'absence et « justificatif fourni » sur `Lesson` ; heures retenues et restitution sur `AbsenceReport`.

**La liste complète, avec justification et priorité (MVP / souhaitable / plus tard), est dans `docs/API-DEMANDES.md`**, avec le `diff` exact entre les deux contrats. Pour le recalculer :

```bash
diff -u docs/api/drissman-openapi.yaml docs/api/drissman-openapi.maquette.yaml
```

### Phases du contrat
Chaque opération porte `x-phase` : `MVP`, `APRES_MVP` ou `SEMESTRE_2` (`src/shared/config/phases.ts`). L'affichage se décide écran par écran (`enabled` dans `src/shared/config/navigation.ts`) ; l'état de chaque fonction est dans `docs/ETAT-DES-FONCTIONS.md`. En mode maquette, certains écrans de phases ultérieures sont affichés parce que les maquettes les montrent (suivi des paiements du gérant, démarrage de séance et notes du moniteur, tableaux de bord du réseau, commissions, modération des avis). Ces opérations existent bien au contrat officiel, mais **le backend ne les fournira peut-être pas dans le même ordre**.

---

## Le faux Kernel et les faux backends

`npm run fake-kernel` démarre **un seul serveur** (port 8080 en développement, 8089 pour les tests Playwright) qui joue **deux rôles à la fois** :

1. **Faux Kernel Yowyob** : page de connexion avec choix du profil, échange de code, jeton, `GET /me/context`.
2. **Faux backend Drissman** : répond aux opérations du contrat, avec des données fictives.

Fichiers (`scripts/`), tous écrits pour ce projet :

| Fichier | Simule |
|---|---|
| `fake-kernel.mjs` | connexion, choix du profil, remise à zéro, vitrine publique (sites, offres, localités) |
| `fake-store.mjs` | les données en mémoire, partagées par toutes les connexions |
| `fake-seed.mjs` | données de départ : l'« Auto-école Démo », ses trois sites, son personnel, 15 dossiers, les séances |
| `fake-access.mjs` | droits : rôle lu dans le contrat (`x-actors`), puis site, dossier ou séance de la personne |
| `fake-planning.mjs` | conflits, créneaux libres, heures décomptées ou rendues |
| `fake-finance.mjs` | échéanciers, commissions, totaux des tableaux de bord |
| `fake-notifications.mjs` | qui est prévenu, et de quoi |
| `fake-enrollment.mjs` | devis, inscription, pièces, paiement, reçus, quotas, contrat, séances |
| `fake-absences.mjs` | absences des élèves et des moniteurs, heures rendues, plages de l'élève |
| `fake-account.mjs` | profil, photo, notifications |
| `fake-manager.mjs` | fiche du site, offres, planning, flotte, personnel, activation |
| `fake-instructor.mjs` | élèves, séances, exécution, notes |
| `fake-admin.mjs` | réseau du super-gérant et supervision du super-administrateur |
| `fake-school.mjs` | forfaits et demande d'inscription d'une auto-école |

**Données partagées.** Tous les profils travaillent sur les mêmes données : une séance planifiée par le gérant apparaît chez le moniteur affecté et chez l'élève concerné. Elles restent en mémoire jusqu'à l'arrêt du programme ; le bouton « Réinitialiser les données de démonstration », sur la page de choix du profil, rétablit le départ. Aucun total n'est écrit en dur : les tableaux de bord se calculent depuis les paiements, les inscriptions et les séances.

Pour suivre un parcours entier, ouvrir deux fenêtres (dont une privée) avec deux profils :

1. **Nouvel élève** : choisir une offre de l'« Auto-école Démo – Akwa », déposer les pièces, soumettre, payer le premier versement.
2. **Secrétaire** : valider les pièces, puis déclarer le dossier complet.
3. **Gérant** : valider l'inscription, planifier une séance en choisissant le moniteur.
4. **Moniteur** : retrouver la séance ; la démarrer, saisir les notes, puis la terminer.
5. **Nouvel élève** : retrouver la séance, les heures, les notes et les notifications.

**Dans les tests** (`FAKE_DEMO_MODE=isolated`), chaque connexion reçoit ses propres données ; un test qui a besoin de plusieurs profils leur donne un monde commun par le cookie `fake_world`.

**Ce que le faux Kernel n'est pas** : il connecte *n'importe qui* avec le profil choisi. Le protocole de connexion (code, PKCE, jeton) est **inventé**. Il ne doit **jamais** tourner en production : le frontend refuse d'ailleurs ce fournisseur en production sauf si `ALLOW_FAKE_AUTH=true` (réservé aux tests de bout en bout).

Les tests unitaires utilisent MSW (`tests/mocks`) ; les tests de bout en bout utilisent le faux Kernel sur le port 8089.

---

## Ce qui est simulé

Tout ce qui suit **fonctionne à l'écran mais n'existe pas pour de vrai**. À ne pas confondre avec du travail terminé.

| Élément | Comment c'est simulé | Ce qu'il faudra |
|---|---|---|
| **Connexion** | faux Kernel, protocole inventé | flux réel du Kernel (voir plus bas) |
| **Toutes les données** (sites, offres, élèves, dossiers, séances, finances…) | en mémoire dans `scripts/fake-*.mjs`, partagées entre les profils, perdues à l'arrêt du programme | backend Drissman |
| **Commissions** | calculées au barème en vigueur, sur un montant hors taxes obtenu avec un taux **supposé** de 19,25 % | règle de taxe à fixer (absente du cahier des charges et du contrat) |
| **Paiements** (Mobile Money, carte) | comportement inventé : aucun fournisseur, aucun argent | intégration du fournisseur de paiement |
| **Opérations ajoutées au contrat** (22 + paramètres) | répondent seulement dans le faux backend | implémentation côté backend |
| **Photos des auto-écoles et des véhicules** | photos de formation à la conduite (Wikimedia Commons, pas prises au Cameroun), sous licences libres (crédits sur `/credits` et `public/images/showcase/CREDITS.md`) | vraies photos fournies par les auto-écoles |
| **Coordonnées de la page Contact** | fictives | vraies coordonnées |
| **Réponses de la FAQ** | rédigées à partir du contrat | validation par l'équipe produit |
| **Textes fixes repris des maquettes** (« Moniteurs qualifiés », « Auto-écoles vérifiées, suivi en temps réel, paiement sécurisé ») | affichés pour toutes les auto-écoles | vérifier qu'ils sont vrais, ou les alimenter par des données |
| **Forfaits d'auto-école** (Essentiel, Pro, Réseau) | liste fictive ; **aucun paiement de forfait** n'est demandé | modèle commercial et paiement |
| **Progression de l'élève** | calculée côté interface (minutes effectuées sur minutes achetées) | à confirmer avec le backend |
| **Répartition par ville (super-gérant)** | calculée depuis les inscriptions actives des sites | opération dédiée |
| **Courbe des six mois du gérant** | un appel `getSiteDashboard` par mois | une série mensuelle en un appel |
| **Fonds de carte** | OpenStreetMap public (usage léger seulement) | fournisseur de tuiles adapté au trafic |

---

## Ce que les autres équipes doivent faire ou corriger

### Équipe Core (Kernel Yowyob)
1. **Activer le Kernel** : `kernel.enabled` est à `false`, `KERNEL_API_KEY` est vide, aucun service n'est déclaré. `yow register-client` est à faire.
2. **Flux de connexion** : adresses d'autorisation, de jeton et de déconnexion ; OIDC ou autre ; PKCE ; identifiant client et secret. Le flux actuel est une **hypothèse**.
3. **Jeton** : format, taille, durée de vie, **rafraîchissement** (il n'y en a aucun : l'utilisateur se reconnecte) et **révocation**.
4. **Déconnexion** : elle n'efface aujourd'hui que le cookie ; le jeton reste valable côté Kernel tant qu'une révocation n'existe pas.
5. **En-têtes à relayer** au Kernel (organisation, agence, tenant) : le relais est fermé et n'en transmet plus aucun venu du navigateur. À revoir à l'activation.
6. **Chemins du Kernel** à déclarer dans `KERNEL_ALLOWED_PATH_PREFIXES`.
7. **Déploiement** : `.yowyob/project.yaml` indique `pathPrefix: /DrissmanFrontend` mais `next.config.ts` n'a pas de `basePath`. À trancher (redirections et cookies concernés).

### Équipe backend
**Fournir l'URL réelle** (`DRISSMAN_API_URL`) et **implémenter les 22 opérations ajoutées** (voir `docs/API-DEMANDES.md`), puis répondre à ces questions, regroupées par sujet.

*Contrat et opérations manquantes*
- Notifications : une opération pour marquer comme lue (`markAllNotificationsRead`), un lien et une catégorie par notification, un niveau d'importance.
- Un demandeur d'auto-école doit pouvoir **déposer et relire ses pièces** (`uploadOrganizationDocument`, `listOrganizationDocuments`, `getOrganization` sont réservés au super-gérant, rôle obtenu seulement après approbation). Quelles pièces sont exigées ?
- Une **série mensuelle** pour le tableau de bord du gérant.
- Le **nom** de la personne dans `listRoleAssignments` (l'interface affiche aujourd'hui les 8 premiers caractères de l'identifiant).
- Les **noms des sites** dans `assignments` (aujourd'hui seulement des identifiants ; le moniteur et l'élève voient « Site 1 »).
- Le nom de l'offre et la date de séance dans les listes du secrétariat ; une recherche par nom de candidat.
- Retrouver le compte d'une personne à affecter.
- L'état d'un véhicule (actif ou en maintenance).
- Les valeurs de `permissions` dans `GET /me/context` (le contrat ne les énumère pas : le menu dépend donc du rôle et de la phase seulement).

*Règles métier à préciser*
- **Taxe** appliquée pour calculer le montant hors taxes des commissions, et définition exacte du montant « net » des tableaux de bord.
- Qui est prévenu de quoi : le cahier des charges ne l'impose que pour une pièce rejetée, un dossier complet et une absence constatée.
- Valeur attendue de `termsVersion`, format du numéro Mobile Money, taille et formats des pièces.
- Délai après lequel un paiement `PENDING` devient `FAILED`, et possibilité de l'annuler ; comportement de `redirectUrl` / `returnUrl` ; filtre `status` sur les paiements d'une inscription.
- Une inscription `DRAFT` expire-t-elle ? Un dossier `INCOMPLETE` se resoumet-il, et par quelle opération ?
- Une décision sur une pièce ou un dossier peut-elle être revue ?
- Les heures des plages de disponibilité sont-elles à l'heure de Douala ? L'ETag d'une offre change-t-il à la publication ?
- `GET /enrollments/{id}/contract` et `/quotas` avant l'activation : 404 ou 409 ?
- `photoUrl` : adresse publique ou protégée par jeton ? (Protégée, elle ne s'afficherait pas.) Limites et formats de la photo de profil.
- `GET /public/sites/{siteId}/reviews` est en `SEMESTRE_2` au contrat alors que la maquette montre les avis.

*Sécurité à implémenter côté serveur*
- **Limiter le débit** de `POST /public/contact-messages` et filtrer les envois automatiques. Le frontend ne pose qu'un frein local (5 envois par minute et par adresse, en mémoire, par instance) : ce n'est pas une protection suffisante.
- Le tenant doit venir **du jeton**, jamais d'un champ ou d'un en-tête envoyé par le client.

### Équipe produit et design
- Les maquettes montrent des **boutons Google et Facebook** et un formulaire de création de compte : non repris (la connexion est déléguée au Kernel, Drissman ne voit jamais un mot de passe). À confirmer.
- Les maquettes sont **contradictoires entre elles** sur plusieurs écrans (voir `docs/MAQUETTE-ECARTS.md`) ; une variante de référence a été retenue par écran.
- Le contenu du menu « Pour les auto-écoles » n'a jamais été dessiné.
- Plusieurs entrées de menu des maquettes n'ont aucun écran dessiné et n'ont pas été construites : Messagerie, Rapports, Maintenance, Examens, Statistiques, Paramètres, Mes résultats, Mes avis, Avis d'aptitude.
- Une réservation de séance par l'élève (décision actuelle : seul le gérant planifie).

---

## Ce qui reste à faire côté frontend

- **Brancher le vrai backend et le vrai Kernel** dès qu'ils sont disponibles, puis retirer le faux fournisseur et les faux serveurs de la configuration de production.
- **Fonctionnalités proposées, non construites, accord attendu** (détail dans `docs/DECISIONS.md`) : appel ou WhatsApp depuis la fiche, « Itinéraire », repère mis en évidence au survol, différences surlignées dans le comparateur, bouton « Souscrire » fixé sur mobile, filtres actifs en étiquettes, recherche par nom d'auto-école, favoris.
- **Phases futures** : les écrans de `SEMESTRE_2` (examens, avis complets) et la messagerie.
- **Remplacer les contenus provisoires** : photos, coordonnées, textes fixes, FAQ (voir le tableau « Ce qui est simulé »).
- **Politique de confidentialité** : le navigateur des visiteurs charge les fonds de carte chez OpenStreetMap, qui reçoit leur adresse IP.
- **Content Security Policy renforcée** : elle garde `'unsafe-inline'` pour les scripts (voir Sécurité). Un nonce par requête demanderait de faire passer toutes les pages par `proxy.ts`.
- **Retirer l'exception du faux Kernel** de la politique de contenu (`http://127.0.0.1:*`) avec le faux Kernel.
- Trois avertissements de lint (`<img>`) à traiter.

---

## Architecture

Next.js 16 (App Router), React 19, TypeScript `strict`, CSS Modules avec les variables de la charte (aucune couleur écrite en dur), TanStack Query, React Hook Form + Zod, Lucide.

**Feature-Sliced Design**, vérifié par ESLint (un import interdit fait échouer le lint) :

```
app/                  routes Next (fichiers courts, ils affichent une vue)
src/
  views/              un écran par route
  widgets/            blocs composés
  features/           une action (verbe + objet) : pay-installment, decide-document…
  entities/           objets du contrat : enrollment, payment, lesson, site…
  shared/             API générée, auth, config, UI, thème, utilitaires
  kernel/             BFF du Kernel (squelette Yowyob)
  theme/              charte (drissman-theme.css)
```

Une couche n'importe que depuis les couches en dessous ; une `feature` n'en importe jamais une autre ; seul `index.ts` d'une tranche est importable de l'extérieur.

Deux relais côté serveur :
- `app/api/bff/[...path]` : vers le backend Drissman (`DRISSMAN_API_URL`).
- `app/api/kernel/[...path]` : vers le Kernel (fermé par défaut).

`proxy.ts` ne fait que rediriger vers la connexion quand il n'y a pas de session.

Détail : `docs/ARCHITECTURE.md`.

---

## Sécurité

Fait (branche `fix/security-hardening`) :
- Relais du Kernel **fermé par défaut** : il ne transmet plus ni jeton, ni organisation, ni agence, ni tenant du navigateur ; il refuse les écritures venues d'un autre site, les chemins détournés et retire `Set-Cookie`.
- Relais Drissman : en-têtes autorisés en liste blanche, contrôle d'origine, corps limité à 10 Mo, délai de 30 s, politique stricte sur les réponses, jamais d'appel aux endpoints « Intégrations ».
- En-têtes : politique de sécurité du contenu, HSTS, Permissions-Policy, `X-Frame-Options`, `nosniff`, `x-powered-by` masqué.
- Limite de débit des écritures publiques (5 par minute et par adresse, 60 au total).
- Faux fournisseur de connexion refusé en production sans accord explicite.
- Dépendances : `npm audit` ne signale aucune vulnérabilité (versions corrigées imposées par `overrides`).

**Limites connues**
- `script-src` garde `'unsafe-inline'` : la politique bloque les scripts d'autres sites, pas ceux injectés dans la page.
- La limite de débit est en mémoire et par instance ; la vraie limite doit être posée sur le serveur frontal et dans le backend.
- La déconnexion ne révoque pas le jeton (voir équipe Core).

Aucun secret n'est dans le dépôt : seul `.env.example` est suivi.

---

## Qualité et vérification automatique

`npm run verify` enchaîne lint, types, dérive du code généré, tests unitaires, build et tests de bout en bout. Dernier résultat complet (02/01/2027, lot 5) : lint sans erreur (3 avertissements `<img>`), 493 tests unitaires et 121 tests de bout en bout réussis, 1 ignoré.

La CI GitHub (`.github/workflows/ci.yml`) exécute `npm ci` puis `npm run verify` à chaque envoi sur `main` et à chaque demande de fusion. Le déploiement (`deploy.yml`) ne tourne que sur le dépôt officiel de `yowyob`.

---

## Documentation du dépôt

| Fichier | Contenu |
|---|---|
| `docs/DECISIONS.md` | décisions prises et questions ouvertes, par thème |
| `docs/API-DEMANDES.md` | ajouts au contrat, justification, priorité, différence exacte avec l'officiel |
| `docs/API-USAGE.md` | utiliser le client d'API généré |
| `docs/MAQUETTE-ECARTS.md` | écarts entre maquettes, contrat et interface |
| `docs/PARCOURS-INSCRIPTION.md` | parcours d'inscription et de paiement |
| `docs/ARCHITECTURE.md` | arborescence et analyse du squelette |
| `docs/maquettes/` | maquettes (images) et `INDEX.md` |
| `docs/charte/` | charte graphique |
| `docs/captures/` | captures d'écran de référence |

---

## Production Yowyob

`docker-compose.prod.yml` déploie uniquement le frontend sur le réseau Traefik externe `yowyob`.
Le `.env` réel est installé sur le serveur par Ansible avec le mode `0600` et n'est jamais commité.
La clé Kernel reste côté serveur dans le BFF ; elle ne doit jamais porter le préfixe `NEXT_PUBLIC_`.

**Avant toute mise en production** : ne pas définir `AUTH_PROVIDER=fake` ni `ALLOW_FAKE_AUTH`, laisser `ENABLE_DEV_UI` vide, renseigner `DRISSMAN_API_URL`, trancher la question du `basePath`.
