# Demandes à l'équipe backend (mode maquette)

Écart entre le contrat officiel `api/drissman-openapi.yaml` (1.0.0-rc.1) et le contrat de travail `api/drissman-openapi.maquette.yaml`. Mis à jour à chaque ajout.

## Ajouts au contrat de travail

| Écran | Opération ou champ | Justification | Priorité (MVP / souhaitable / plus tard) |
|---|---|---|---|
| Accueil (05) | `GET /public/sites` : paramètres `minRating`, `verified`, `installments` | Filtres « Note minimale », « Établissement vérifié », « Paiement échelonné » | MVP |
| Accueil (05) | `PublicSiteSummary.photoUrl` | Photo sur chaque carte | MVP |
| Accueil (05) | `PublicSiteSummary.startingPrice` | « À partir de … FCFA » | MVP |
| Accueil (05) | `GET /public/offers` (`listPublicOffers`) | Onglet « Offres » et son compteur | MVP |
| Accueil (05) | `GET /public/locations` (`listPublicLocations`), schéma `PublicLocation` | Listes « Ville » et « Quartier » | MVP |
| Recherche (10) | `GET /public/sites` : `licenceCategories`, `maxPrice`, `examFeeIncluded`, `openNow` ; valeurs de `sort` : `relevance`, `distance`, `rating`, `price` | Filtres et tri de la recherche | MVP |
| Recherche (10) | `PublicSiteSummary.location` | Repères sur la carte | MVP |
| Fiche (10) | `PublicSite` : `photos`, `description`, `highlights`, `yearsExperience`, `successRate` | Mosaïque, « À propos », chiffres clés | souhaitable |
| Fiche (10) | `PublicSite` : `ratingBreakdown`, `team`, `vehicles`, `faq` | Avis, onglets « Équipe », « Véhicules », « FAQ » | souhaitable |
| Offres et détail (10, 05) | `PublicOffer` : `photoUrl`, `description`, `validityMonths`, `popular` | Photo, accroche, validité, badge « Populaire » | souhaitable |

| Dossiers du secrétariat | paramètre `q` sur `GET /sites/{siteId}/enrollments` | champ « Rechercher un dossier » | souhaitable |
| Dossiers du secrétariat | champ `Enrollment.offerName` | colonne « Offre » du tableau | souhaitable |
| Inscription d’une auto-école (02, 03, 08) | `GET /public/organization-plans` (`listOrganizationPlans`), schéma `OrganizationPlan` | Étape « Forfait » : Essentiel, Pro, Réseau | souhaitable |
| Inscription d’une auto-école (02, 03) | `OrganizationCreate.planCode` | Forfait choisi | souhaitable |
| Contact (08) | `POST /public/contact-messages` (`createContactMessage`), schéma `ContactMessageInput` | Formulaire « Envoyer le message » ; **limiter le débit et filtrer les envois automatiques côté serveur** | souhaitable |
| Notifications (03, 09) | `POST /me/notifications/read-all` (`markAllNotificationsRead`) | « Tout marquer comme lu » | souhaitable |
| Suivi de la demande (08) | `GET /me/organizations` (`listMyOrganizations`) | `getOrganization` est réservé au super-gérant : le demandeur ne peut pas suivre sa demande | MVP |

## Libellés écrits faute de libellé au contrat

Accueil : « Toutes les notes », « 3 et plus », « 4.5 et plus » (options de la note minimale, seule « 4 et plus » est lisible) ; « Nous contacter » et « Se connecter » (menu « Pour les auto-écoles », jamais ouvert sur les maquettes).

Vitrine (10) : « Trier par : Meilleure note », « Prix croissant », « Distance » ; contenus des rubriques « Équipe », « Véhicules », « FAQ » et « Bon à savoir ».

À noter pour le backend : la fiche appelle `GET /public/sites/{siteId}/reviews`, présent au contrat officiel mais en phase `SEMESTRE_2`.

## Différence entre les deux contrats

Commande (depuis la racine du projet) :

```sh
diff -u docs/api/drissman-openapi.yaml docs/api/drissman-openapi.maquette.yaml
```

Résultat au 21/12/2026 (vérifié aussi par `tests/maquette-contract.test.ts`, qui refuse toute suppression ou modification) :

```diff
--- docs/api/drissman-openapi.yaml	2026-12-19 18:52:12.000000000 +0100
+++ docs/api/drissman-openapi.maquette.yaml	2026-12-21 17:10:41.067000312 +0100
@@ -262,6 +262,168 @@
           $ref: '#/components/responses/E403'
         '502':
           $ref: '#/components/responses/E502'
+  # AJOUT MAQUETTE : accueil (05) – onglet « Offres (120) », toutes auto-écoles confondues
+  /api/v1/public/offers:
+    x-maquette-added: true
+    get:
+      tags:
+      - Vitrine
+      operationId: listPublicOffers
+      summary: Lister les offres publiées
+      x-phase: MVP
+      x-actors:
+      - VISITEUR
+      security: []
+      parameters:
+      - name: city
+        in: query
+        required: false
+        schema:
+          type: string
+      - name: district
+        in: query
+        required: false
+        schema:
+          type: string
+      # AJOUT MAQUETTE : accueil (05) – filtre « Note minimale »
+      - name: minRating
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: number
+          format: double
+      # AJOUT MAQUETTE : accueil (05) – filtre « Établissement vérifié »
+      - name: verified
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
+      # AJOUT MAQUETTE : accueil (05) – filtre « Paiement échelonné »
+      - name: installments
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      - $ref: '#/components/parameters/Sort'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/PublicOfferPage'
+        '400':
+          $ref: '#/components/responses/E400'
+  # AJOUT MAQUETTE : accueil (05) – listes « Ville » et « Quartier »
+  /api/v1/public/locations:
+    x-maquette-added: true
+    get:
+      tags:
+      - Vitrine
+      operationId: listPublicLocations
+      summary: Villes et quartiers couverts
+      x-phase: MVP
+      x-actors:
+      - VISITEUR
+      security: []
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                type: array
+                items:
+                  $ref: '#/components/schemas/PublicLocation'
+  # AJOUT MAQUETTE : inscription d'une auto-école (02, 03, 08) – étape « Forfait »
+  /api/v1/public/organization-plans:
+    x-maquette-added: true
+    get:
+      tags:
+      - Vitrine
+      operationId: listOrganizationPlans
+      summary: Forfaits proposés aux auto-écoles
+      x-phase: MVP
+      x-actors:
+      - VISITEUR
+      security: []
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                type: array
+                items:
+                  $ref: '#/components/schemas/OrganizationPlan'
+  # AJOUT MAQUETTE : suivi d'inscription d'une auto-école (08) – le demandeur n'est pas encore super-gérant
+  /api/v1/me/organizations:
+    x-maquette-added: true
+    get:
+      tags:
+      - Auto-écoles
+      operationId: listMyOrganizations
+      summary: Mes demandes d'inscription d'auto-école
+      x-phase: MVP
+      x-actors:
+      - TOUT_UTILISATEUR_CONNECTE
+      parameters:
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      - $ref: '#/components/parameters/Sort'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/OrganizationPage'
+        '401':
+          $ref: '#/components/responses/E401'
+  # AJOUT MAQUETTE : page Contact (08) – formulaire « Envoyer le message »
+  /api/v1/public/contact-messages:
+    x-maquette-added: true
+    post:
+      tags:
+      - Vitrine
+      operationId: createContactMessage
+      summary: Envoyer un message à l'équipe DRISSMAN
+      x-phase: MVP
+      x-actors:
+      - VISITEUR
+      security: []
+      requestBody:
+        required: true
+        content:
+          application/json:
+            schema:
+              $ref: '#/components/schemas/ContactMessageInput'
+      responses:
+        '202':
+          description: Message pris en compte.
+        '400':
+          $ref: '#/components/responses/E400'
+  # AJOUT MAQUETTE : notifications (03, 09) – « Tout marquer comme lu »
+  /api/v1/me/notifications/read-all:
+    x-maquette-added: true
+    post:
+      tags:
+      - Notifications
+      operationId: markAllNotificationsRead
+      summary: Marquer toutes mes notifications comme lues
+      x-phase: MVP
+      x-actors:
+      - TOUT_UTILISATEUR_CONNECTE
+      responses:
+        '204':
+          description: Succès.
+        '401':
+          $ref: '#/components/responses/E401'
   /api/v1/public/licence-categories:
     get:
       tags:
@@ -332,6 +494,59 @@
         required: false
         schema:
           $ref: '#/components/schemas/LicenceCode'
+      # AJOUT MAQUETTE : accueil (05) – filtre « Note minimale »
+      - name: minRating
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: number
+          format: double
+      # AJOUT MAQUETTE : accueil (05) – filtre « Établissement vérifié »
+      - name: verified
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
+      # AJOUT MAQUETTE : accueil (05) – filtre « Paiement échelonné »
+      - name: installments
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
+      # AJOUT MAQUETTE : recherche avec carte (10) – cases « Catégorie de permis » (choix multiple)
+      - name: licenceCategories
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: array
+          items:
+            $ref: '#/components/schemas/LicenceCode'
+      # AJOUT MAQUETTE : recherche avec carte (10) – « Fourchette de prix »
+      - name: maxPrice
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: integer
+          format: int64
+      # AJOUT MAQUETTE : recherche avec carte (10) – « Frais d’examen inclus »
+      - name: examFeeIncluded
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
+      # AJOUT MAQUETTE : recherche avec carte (10) – « Ouvert maintenant »
+      - name: openNow
+        in: query
+        required: false
+        x-maquette-added: true
+        schema:
+          type: boolean
       - $ref: '#/components/parameters/Page'
       - $ref: '#/components/parameters/Size'
       - $ref: '#/components/parameters/Sort'
@@ -2191,6 +2406,13 @@
         required: false
         schema:
           $ref: '#/components/schemas/FileStatus'
+      # AJOUT MAQUETTE : dossiers du secrétariat (03) – « Rechercher un dossier » par nom du candidat
+      - name: q
+        in: query
+        required: false
+        schema:
+          type: string
+        x-maquette-added: true
       - $ref: '#/components/parameters/Page'
       - $ref: '#/components/parameters/Size'
       - $ref: '#/components/parameters/Sort'
@@ -7203,6 +7425,33 @@
         reviewCount:
           type: integer
           format: int32
+        # AJOUT MAQUETTE : accueil (05) – photo de la carte
+        photoUrl:
+          type: string
+          format: uri-reference
+          x-maquette-added: true
+        # AJOUT MAQUETTE : accueil (05) – « À partir de … FCFA »
+        startingPrice:
+          $ref: '#/components/schemas/Money'
+          x-maquette-added: true
+    # AJOUT MAQUETTE : accueil (05) – listes « Ville » et « Quartier »
+        # AJOUT MAQUETTE : recherche avec carte (10) – repères sur la carte
+        location:
+          $ref: '#/components/schemas/GeoPoint'
+          x-maquette-added: true
+    PublicLocation:
+      type: object
+      x-maquette-added: true
+      required:
+      - city
+      - districts
+      properties:
+        city:
+          type: string
+        districts:
+          type: array
+          items:
+            type: string
     PublicSite:
       type: object
       required:
@@ -7248,6 +7497,85 @@
         reviewCount:
           type: integer
           format: int32
+        # AJOUT MAQUETTE : fiche auto-école (10) – mosaïque de photos
+        photos:
+          type: array
+          items:
+            type: string
+            format: uri-reference
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – « À propos de nous »
+        description:
+          type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – points forts
+        highlights:
+          type: array
+          items:
+            type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – « Plus de 10 ans d’expérience »
+        yearsExperience:
+          type: integer
+          format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – « Taux de réussite »
+        successRate:
+          type: integer
+          format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – répartition des avis de 5 à 1 étoile
+        ratingBreakdown:
+          type: array
+          items:
+            type: integer
+            format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – onglet « Équipe »
+        team:
+          type: array
+          items:
+            type: object
+            required:
+            - name
+            - role
+            properties:
+              name:
+                type: string
+              role:
+                type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – onglet « Véhicules »
+        vehicles:
+          type: array
+          items:
+            type: object
+            required:
+            - label
+            - licenceCategory
+            properties:
+              label:
+                type: string
+              licenceCategory:
+                $ref: '#/components/schemas/LicenceCode'
+              photoUrl:
+                type: string
+                format: uri-reference
+          x-maquette-added: true
+        # AJOUT MAQUETTE : fiche auto-école (10) – onglet « FAQ »
+        faq:
+          type: array
+          items:
+            type: object
+            required:
+            - question
+            - answer
+            properties:
+              question:
+                type: string
+              answer:
+                type: string
+          x-maquette-added: true
     Installment:
       type: object
       required:
@@ -7343,6 +7671,24 @@
         validUntil:
           type: string
           format: date-time
+        # AJOUT MAQUETTE : offres et détail (10, 05) – photo de l’offre
+        photoUrl:
+          type: string
+          format: uri-reference
+          x-maquette-added: true
+        # AJOUT MAQUETTE : offres et détail (10, 05) – accroche de l’offre
+        description:
+          type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : offres et détail (10, 05) – « Validité : 2 ans »
+        validityMonths:
+          type: integer
+          format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : offres et détail (10, 05) – badge « Populaire »
+        popular:
+          type: boolean
+          x-maquette-added: true
       description: totalPrice est le montant dû à la souscription. Si examFeeIncluded est faux, examFee est un coût
         à prévoir en plus.
     PublicReview:
@@ -7461,6 +7807,53 @@
         email:
           type: string
           format: email
+        # AJOUT MAQUETTE : inscription d'une auto-école (02, 03) – forfait choisi à l'étape 1
+        planCode:
+          type: string
+          x-maquette-added: true
+    # AJOUT MAQUETTE : page Contact (08) – champs du formulaire
+    ContactMessageInput:
+      type: object
+      x-maquette-added: true
+      required:
+      - name
+      - email
+      - message
+      properties:
+        name:
+          type: string
+          maxLength: 120
+        email:
+          type: string
+          format: email
+        message:
+          type: string
+          maxLength: 2000
+    # AJOUT MAQUETTE : inscription d'une auto-école (02, 03, 08) – cartes des forfaits
+    OrganizationPlan:
+      type: object
+      x-maquette-added: true
+      required:
+      - code
+      - name
+      - tagline
+      - monthlyPrice
+      - features
+      properties:
+        code:
+          type: string
+        name:
+          type: string
+        tagline:
+          type: string
+        monthlyPrice:
+          $ref: '#/components/schemas/Money'
+        features:
+          type: array
+          items:
+            type: string
+        popular:
+          type: boolean
     Organization:
       type: object
       required:
@@ -8289,6 +8682,10 @@
         quoteId:
           type: string
           format: uuid
+        # AJOUT MAQUETTE : dossiers du secrétariat (02, 03) – colonne « Offre »
+        offerName:
+          type: string
+          x-maquette-added: true
         licenceCategory:
           $ref: '#/components/schemas/LicenceCode'
         status:
```

## Règles pour un ajout

- Commentaire `# AJOUT MAQUETTE : <écran> – <raison>` et propriété `x-maquette-added: true` (pour une valeur d'énumération ajoutée, la propriété se pose sur le schéma qui la porte).
- Une opération ajoutée porte aussi `x-phase`, sinon elle n'est pas simulée dans les tests.
- Puis `npm run generate:api`, simulation dans le faux Kernel, et une ligne dans le tableau ci-dessus.
