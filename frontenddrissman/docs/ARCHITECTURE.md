# Architecture du frontend Drissman (adaptation au squelette Yowyob)

Date de l'analyse : 20/12/2026. Méthode : lecture seule du dépôt, sans installation ni exécution de commande npm (pas de `node_modules`).
Chaque affirmation est suivie de sa source entre parenthèses. « Hypothèse : » marque ce qui n'est pas vérifié dans un fichier.
Abréviations : **PDF** = `docs/Arborescence du frontend Drissman v2.pdf` ; **CLAUDE** = `CLAUDE.md`.

## 1. Structure réelle générée

Généré par Yowyob Initializr 4.3.0, modèle `frontend-nextjs` 0.1.0, le 14/12/2026 (`.yowyob/lock.yaml`).

### 1.1 Arbre (3 niveaux, fichiers suivis par git + fichiers non suivis utiles)

```
frontenddrissman/
├── app/                                  # routes Next (racine)            (app/layout.tsx)
│   ├── layout.tsx  page.tsx
│   └── api/kernel/[...path]/route.ts     # BFF Kernel (GET/POST/PUT/PATCH/DELETE)
├── src/                                  # alias @/* -> ./src/*            (tsconfig.json)
│   ├── components/.gitkeep
│   ├── features/home/KernelStatusCard.tsx
│   ├── kernel/kernelClient.ts
│   ├── kernel/server/kernelProxy.ts
│   ├── lib/.gitkeep
│   └── theme/globals.css                 # + drissman-theme.css (non suivi par git)
├── public/.gitkeep
├── scripts/check-production-compose.sh
├── .github/workflows/{ci,deploy,docker-publish}.yml
├── .yowyob/{project.yaml,lock.yaml,infrastructure.yaml,features.json}
├── Dockerfile  docker-compose.yml  docker-compose.prod.yml
├── next.config.ts  tsconfig.json  next-env.d.ts  package.json
├── .env.example  README.md  FEATURES.md
└── docs/ (api, charte, maquettes, DECISIONS.md, PDF)   # non générés par Yowyob
```
Source : `git ls-files` et `find` du 20/12/2026. Fichiers non suivis : `.env.local`, `CLAUDE.md`, `PROMPTS-CLAUDE-CODE.md`, `docs/`, `src/theme/drissman-theme.css` (`git status`).
Il n'existe ni `src/app`, ni `proxy.ts`, ni `middleware.ts`, ni `.gitignore` (vérifié : `.gitignore` vide/absent, absent de `git ls-files`).

### 1.2 Conventions du modèle

| Point | Valeur | Source |
|---|---|---|
| Architecture déclarée | `feature-sliced` | `.yowyob/project.yaml` |
| Runtime | TypeScript, Node 22, Next.js, npm | `.yowyob/project.yaml`, `Dockerfile` |
| État serveur | TanStack Query (dépendance présente) | `project.yaml`, `package.json` |
| Style | `yowyob-theme` ; Tailwind demandé mais « unsupported » | `project.yaml`, `.yowyob/features.json` |
| TypeScript | `strict: true`, `moduleResolution: bundler`, alias `@/*` | `tsconfig.json` |
| Sortie de build | `output: "standalone"` | `next.config.ts` |
| Docker | 3 étapes (deps, build, runner), `node server.js`, port 3000 | `Dockerfile` |
| Déploiement | Traefik, réseau externe `yowyob`, domaine `DrissmanFrontend.yowyob.com`, `pathPrefix /DrissmanFrontend` | `docker-compose.prod.yml`, `project.yaml` |
| Kernel | `enabled: false`, aucun service consommé, `clientId: frontenddrissman` | `project.yaml` |
| Infrastructure | PostgreSQL, Redis, Kafka, Elasticsearch, MinIO désactivés | `.yowyob/infrastructure.yaml` |
| Fichiers verrouillés | README, package.json, Dockerfile, composes, `.env.example`, script, workflows, `.yowyob/*`, FEATURES.md | `.yowyob/lock.yaml` (`generatedFiles`) |
| Rôle du code Kernel | BFF avec clé serveur `KERNEL_API_KEY`, en-têtes relayés par liste blanche, chemins limités par `KERNEL_ALLOWED_PATH_PREFIXES` | `src/kernel/server/kernelProxy.ts`, `.env.example` |
| Client Kernel | `kernelFetch`, délai 10 s, erreur `KernelApiError` | `src/kernel/kernelClient.ts` |
| Page d'accueil | Page de démonstration Yowyob + `KernelStatusCard` | `app/page.tsx` |

Le modèle ne reprend donc de FSD que le nom `features/` ; il n'a pas de `views`, `widgets`, `entities`, `shared`.
Hypothèse : `components/` et `lib/` (vides, `.gitkeep`) sont des dossiers génériques du modèle, sans règle d'usage écrite dans le dépôt.

## 2. Comparaison avec l'arborescence du PDF et décisions

Aucun fichier n'est déplacé. « Décision » = ce que les tâches suivantes doivent appliquer.

| # | PDF (section 4 et 12) | Réel | Décision | Justification |
|---|---|---|---|---|
| 1 | Routes dans `src/app` | `app/` à la racine (`app/layout.tsx`) | **Garder `app/` à la racine.** Ne pas créer `src/app`. | Next ignore `src/app` si `app/` existe ; CLAUDE §2bis le dit déjà. Le PDF (section 12) prévoyait d'adopter les noms du modèle. |
| 2 | `src/proxy.ts` | Absent | **Créer `proxy.ts` à la racine.** | CLAUDE §2. Hypothèse : en Next 16 avec `app/` racine, `proxy.ts` doit être au même niveau que `app/` (à vérifier dans la doc Next 16 à l'implémentation). |
| 3 | Couches `views, widgets, features, entities, shared` sous `src/` | Seul `src/features` existe | **Créer `src/views`, `src/widgets`, `src/entities`, `src/shared`.** Garder `src/features`. | Noms identiques à ceux du PDF et de CLAUDE §3 ; `features` du modèle est compatible. |
| 4 | — | `src/features/home/KernelStatusCard.tsx` (tranche sans `index.ts`, ni segments `ui/model/api`) | **Conserver tant qu'une tâche ne la remplace pas** ; elle ne respecte pas la règle « seul `index.ts` est importable » (`app/page.tsx` importe le fichier directement). | CLAUDE §2bis (ne pas réorganiser sans demande). À corriger avec la page d'accueil réelle. |
| 5 | — | `src/components/`, `src/lib/` vides | **Ne pas les utiliser** ; le code générique va dans `src/shared/ui` et `src/shared/lib`. Ne pas les supprimer sans demande. | Éviter deux endroits pour le code générique. |
| 6 | `shared/theme/{tokens.css, fonts.ts, status.ts}` | `src/theme/globals.css` (modèle) et `src/theme/drissman-theme.css` (charte, non suivi) | **Garder `src/theme/drissman-theme.css`** comme fichier de tokens ; créer `shared/theme/fonts.ts` et `status.ts` ; importer le thème Drissman dans `app/layout.tsx`. | CLAUDE §2bis. Écart de nom : CLAUDE §5 et le PDF parlent de `tokens.css`, qui n'existe pas (cf. §5.8). |
| 7 | `app/api/bff/[...path]/route.ts` (backend Drissman) | Seul `app/api/kernel/[...path]/route.ts` existe | **Créer le deuxième BFF** `app/api/bff/[...path]/route.ts` ; ne pas modifier le BFF Kernel. | PDF section 12 (« inspecter, ajouter seulement le relais cookie ») ; CLAUDE §2bis. Le BFF Kernel relaie un `Authorization` fourni par le navigateur : il ne fait pas de cookie de session (`kernelProxy.ts`). |
| 8 | `shared/api/kernel` | `src/kernel/` | **Garder `src/kernel/` tel quel.** Ne pas créer `shared/api/kernel`. | Fichiers à conserver (CLAUDE §2bis). Hypothèse : à terme, `kernelClient` sera réexporté depuis `shared/api` si une tâche le demande. |
| 9 | `shared/api/{generated,http,errors}` | Absent | **Créer** sous `src/shared/api/`. | CLAUDE §4. |
| 10 | `openapi/drissman-openapi.yaml` | `docs/api/drissman-openapi.yaml` | **Garder `docs/api/`** comme copie unique du contrat ; le générateur lit ce fichier. | CLAUDE §1 (le contrat est dans `docs/api/`). Éviter deux copies qui divergent. |
| 11 | `tests/{e2e,mocks}` | Aucun test, aucun outil | **Créer `tests/e2e` (Playwright) ; tests unitaires à côté du code (`*.test.ts`) ; mocks MSW dans `tests/mocks`.** | PDF section 4 ; CLAUDE §2. Hypothèse : le PDF ne précise pas l'emplacement des tests unitaires. |
| 12 | Nom `drissman-web` (`yow init frontend --name drissman-web`) | Projet nommé `frontenddrissman` | **Garder `frontenddrissman`** dans les fichiers du modèle ; `drissman-web` reste l'intitulé de CLAUDE. | `project.yaml`, `package.json`. Le renommage toucherait des fichiers verrouillés. |
| 13 | `shared/config/{env,phases}` | Absent | **Créer** `src/shared/config/phases.ts` et `env.ts`. | CLAUDE §6. |
| 14 | Noms des couches du modèle (point à valider, section 12) | Voir lignes 1 à 5 | **Point levé** : le modèle impose `app/` racine, `src/features`, `src/kernel`, `src/theme`, et rien d'autre. | Observation directe du dépôt. |

## 3. Commandes réelles

Source : `package.json`, `Dockerfile`, `.github/workflows/ci.yml`, `README.md`. Aucune n'a été exécutée (pas de `node_modules`).

| Usage | Commande | État |
|---|---|---|
| Installation | `npm install` (README, `ci.yml`, Dockerfile) | Existe. Pas de `package-lock.json` : installation non reproductible. |
| Développement | `npm run dev` (`next dev`) | Existe. |
| Lint | `npm run lint` = `next lint` | **Cassé** : CLAUDE §2 indique que `next lint` est supprimé de Next 16. Aucune configuration ESLint. Cible : `eslint .`. |
| Types | `npm run typecheck` (`tsc --noEmit`) | Existe, exécutée par la CI. |
| Build | `npm run build` (`next build`) | Existe, exécutée par la CI. |
| Démarrage prod | `npm run start` (`next start`) ; en conteneur : `node server.js` | Existe (`output: standalone`). |
| Tests unitaires | — | À ajouter (Vitest + Testing Library). |
| Tests e2e | — | À ajouter (Playwright). |
| Génération API | — | À ajouter, sortie dans `src/shared/api/generated`. Outil non choisi. |
| Docker local | `docker compose up --build` (`docker-compose.yml`, lit `.env.local`) | Existe. Hypothèse : commande standard, non lancée. |
| Contrôle compose prod | `bash scripts/check-production-compose.sh . docker-compose.prod.yml web frontenddrissman` | Existe, exécuté par la CI. |

Le CI (`ci.yml`) exécute : contrôle compose, `npm install`, `npm run typecheck`, `npm run build`. Pas de lint, pas de tests.

## 4. Ce qui manque pour appliquer CLAUDE.md

| Manque | Exigence | Source du constat |
|---|---|---|
| `.gitignore` | Aucun secret dans le dépôt (§8) ; `.env.local`, `node_modules`, `.next` ne doivent pas être commités | absent de `git ls-files` ; `.env.local` non suivi |
| Dépendances figées + `package-lock.json` | CLAUDE §2bis | `package.json` : tout en `latest` |
| Configuration ESLint (`eslint.config.*`) et script `eslint .` | §2, §3, §8 | aucun fichier de config |
| Règles de frontières FSD (ex. `eslint-plugin-boundaries`, **hypothèse** : outil à valider), imports par `index.ts` seulement, pas de `any`, pas de `@ts-ignore` | §3, §8 | absentes |
| Vitest + Testing Library | §2, §8 | absents de `package.json` |
| Playwright | §2 | absent |
| MSW | §2 | absent |
| Génération OpenAPI (types + clients) et contrôle « generated = contrat » en CI | §4 ; PDF section 12 | absents |
| React Hook Form, Lucide | §2 | absents (`zod` et `@tanstack/react-query` présents) |
| `next/font` (Plus Jakarta Sans, Inter) | §5 | `app/layout.tsx` n'en utilise pas |
| Import de `drissman-theme.css` et retrait des couleurs de `globals.css` | §2bis, §5 | `app/layout.tsx` importe `globals.css` seulement |
| `shared/theme/status.ts`, composant `StatusBadge` | §5 | absents |
| BFF Drissman, cookies HttpOnly, `DRISSMAN_API_URL` dans `.env.example` | §2bis, §4 | absents |
| `proxy.ts` | §2 | absent |
| `src/shared/config/phases.ts` | §6 | absent |
| Dictionnaire d'erreurs `shared/api/errors` | §4 | absent |
| CI : lint, tests, vérification du dossier généré | §8 | `ci.yml` : typecheck + build seulement |
| Page d'accueil Drissman (SEO, `lang="fr"` déjà présent, titre et description à remplacer) | §2 | `app/page.tsx`, `app/layout.tsx` (métadonnées « Projet généré par Yowyob Initializr ») |

Note : `.env.example`, `Dockerfile` et `ci.yml` figurent dans `lock.yaml` (`generatedFiles`). CLAUDE §2bis interdit de les modifier sans demande ; les ajouts ci-dessus qui les touchent (`DRISSMAN_API_URL`, lint en CI) exigent donc une demande explicite. CLAUDE §2bis prévoit lui-même l'ajout de `DRISSMAN_API_URL` à `.env.example`.

## 5. Éléments du modèle qui contredisent CLAUDE.md ou le contrat

1. **Pas de `.gitignore`** : `.env.local` (variables serveur, dont `KERNEL_API_KEY`, valeur non lue ici) serait commité par un `git add .`. Contredit CLAUDE §8. **Priorité haute.**
2. **`kernelProxy.ts` relaie `authorization`, `x-organization-id`, `x-agency-id` et `x-tenant-id` envoyés par le navigateur** (`FORWARDABLE_REQUEST_HEADERS`, `buildHeaders`). CLAUDE §4 : le tenant vient du jeton, jamais d'un en-tête client ; CLAUDE §2 : le navigateur ne voit jamais un jeton. Atténuant : le fichier indique que le Kernel revalide le tenant (commentaire de `buildHeaders`). Concerne le BFF Kernel, pas le BFF Drissman. Fichier à conserver : à signaler à l'équipe Core.
3. **`kernelClient.ts` envoie `X-Tenant-Id` et `X-Client-Id` issus de `NEXT_PUBLIC_*`** et accepte un `accessToken` en paramètre (code exécutable dans le navigateur). Même remarque que le point 2.
4. **`KERNEL_ALLOWED_PATH_PREFIXES=api/`** est la valeur par défaut ; `.env.example` reconnaît lui-même que c'est trop large. À restreindre quand le Kernel sera activé (équipe Core).
5. **Le contrat interdit d'appeler `/integrations/*`** (CLAUDE §4) : aucun code du modèle ne le fait (`grep` sur `app/` et `src/` : aucune occurrence, **hypothèse** : vérification par lecture des 6 fichiers sources).
6. **CI sans lint ni tests** alors que CLAUDE §8 les exige avant de déclarer une tâche terminée. CLAUDE §2 dit pourtant « typecheck puis build doivent toujours passer » : cohérent pour l'existant, insuffisant pour la cible.
7. **Dockerfile en `npm install` sans lockfile** : build non reproductible ; `package*.json` copiés, donc un lockfile sera pris en compte sans changer le Dockerfile (`COPY package*.json`). `npm install` utilisera le lockfile s'il existe.
8. **Nommage du thème** : CLAUDE §5 dit « uniquement les variables de `tokens.css` » ; le fichier réel est `src/theme/drissman-theme.css` (son en-tête indique « Destination : src/shared/theme/tokens.css »). Deux emplacements possibles : à trancher (question 3).
9. **`globals.css`** : thème sombre avec couleurs et dégradé en dur, écrasé selon CLAUDE §2bis ; `app/layout.tsx` l'importe encore.
10. **Cohérent, aucune contradiction** : `lang="fr"` (`app/layout.tsx`), TypeScript strict (`tsconfig.json`), Tailwind non installé (`features.json`), Kernel désactivé (`project.yaml`), `proxy.ts` absent donc pas d'ancien `middleware.ts`.

## 6. Questions ouvertes

1. **`.gitignore`** : puis-je en créer un (Next, `.env*` sauf `.env.example`, `node_modules`, `.next`) ? Il est hors du périmètre de cette tâche.
2. **Kernel** : l'équipe Core confirme-t-elle que le relais d'`authorization`, `x-tenant-id`, `x-organization-id` envoyés par le navigateur est voulu, vu CLAUDE §4 ? Quand le Kernel sera activé, quel jeu de `KERNEL_ALLOWED_PATH_PREFIXES` ?
3. **Fichier de tokens** : garder `src/theme/drissman-theme.css` (décision par défaut ici) ou le déplacer vers `src/shared/theme/tokens.css` comme dans le PDF ? Si on garde le premier, corriger la mention « `tokens.css` » de CLAUDE §5.
4. **Fichiers verrouillés** : accord pour modifier `.env.example` (`DRISSMAN_API_URL`), `ci.yml` (lint, tests) et `package.json` (versions, scripts), listés dans `.yowyob/lock.yaml` ? Un `yow upgrade` éventuel pourrait les réécrire (**hypothèse** : comportement non documenté dans le dépôt).
5. **Outil de génération OpenAPI** : openapi-typescript, Orval ou autre ? Le PDF cite openapi-typescript « par exemple ». Choix à valider.
6. **Plugin de frontières ESLint** : `eslint-plugin-boundaries`, `@feature-sliced/eslint-config` ou règles `no-restricted-imports` ? Choix à valider.
7. **Emplacement des tests unitaires** : à côté du code (proposé) ou sous `tests/` ?
8. **`proxy.ts` en Next 16 avec `app/` racine** : emplacement exact à confirmer dans la documentation de la version figée (non vérifié ici, pas de `node_modules`).
9. **Version de Next** : `next` est en `latest`, donc la version réelle n'est pas connue du dépôt ; CLAUDE et le PDF disent Next 16. À figer à l'installation.
10. **Nom `drissman-web` vs `frontenddrissman`** (`project.yaml`, `package.json`) : renommer ou garder ?
11. **Tranche `home`** : la remplacer par la vitrine Drissman à la tâche « accueil » ? Elle ne respecte pas la règle `index.ts`.
12. **Services Kernel, `KERNEL_API_KEY`, `yow register-client`** et **URL du backend Drissman** : déjà dans `docs/DECISIONS.md` (équipe Core et équipe backend).

## Sécurité du BFF

Code : `app/api/bff/[...path]/route.ts`, `src/shared/auth/`, `proxy.ts`.

### Flux
`/login` → `/login/start` (cookie de connexion : `state`, vérificateur PKCE) → Kernel → `/callback` (vérification de `state`, échange du code côté serveur) → cookie `__Host-drissman_session`. Ensuite le navigateur appelle `/api/bff/api/v1/…`, et le relais ajoute `Authorization: Bearer`. Les pages serveur lisent `GET /me/context` directement avec le même jeton.

### Protections en place
| Risque | Mesure |
|---|---|
| Vol du jeton par script | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`, préfixe `__Host-` ; jeton absent des pages et des réponses |
| Usurpation d'identité ou de tenant | Liste blanche d'en-têtes : `accept`, `accept-language`, `content-type`, `idempotency-key`, `if-match` |
| Accès aux intégrations, traversée de chemin | `api/v1/…` seulement, caractères restreints par segment (ni `;` ni `%`), `integrations` refusé |
| Requête forgée depuis un autre site ou sous-domaine | Écritures et déconnexion réservées à la même origine |
| Script dans un fichier téléchargé | `Content-Security-Policy: sandbox` (hors PDF) et `nosniff` |
| Détournement de clic | `X-Frame-Options: DENY` sur tout le site |
| Redirection ouverte | `next` limité à un chemin interne ; adresses bâties sur `APP_BASE_URL` |
| Détournement de la connexion | `state` et PKCE |
| Fuite par le backend | En-têtes de réponse en liste blanche (jamais `Set-Cookie`), redirections refusées, réponses `no-store` |

`proxy.ts`, les layouts par rôle et le menu ne sont que de l'affichage : **le contrôle des droits relève du backend**.

### Revue de sécurité (20/12/2026) : points restants
1. **`app/api/kernel` (modèle Yowyob, non modifié)** : relaie `Authorization` et `X-Tenant-Id` fournis par le navigateur, avec la clé API serveur, sur `api/` par défaut et sans contrôle d'origine. Aujourd'hui `KERNEL_API_KEY` est vide ; **à corriger ou restreindre avant d'activer le Kernel** (équipe Core).
2. **Limite de taille** (prompt 7) : le relais refuse un corps de plus de 10 Mo (`413`, en-tête annoncé puis taille réelle). Valeur provisoire : le contrat ne donne pas la taille maximale d'une pièce ; le corps reste chargé en mémoire. À réajuster, et à doubler d'une limite au niveau du serveur frontal.
3. **Déconnexion sans révocation** : le cookie est effacé, mais le jeton reste valide jusqu'à expiration tant que le flux du Kernel est inconnu.
4. **Jeton stocké tel quel** dans le cookie : un JWT de plus de 4 Ko serait refusé par le navigateur.
5. **Pas de `Content-Security-Policy` sur les pages** (seulement sur le relais) : à ajouter avec des nonces.
6. **Aucune limitation de débit** sur le relais ni sur la connexion : à prévoir sur le serveur frontal.
7. **`AUTH_PROVIDER=fake`** ne doit jamais être défini en production. Le vrai backend refuserait ses jetons, mais l'interface s'afficherait.
