# Demandes à l'équipe backend (mode maquette)

Écart entre le contrat officiel `api/drissman-openapi.yaml` (1.0.0-rc.1) et le contrat de travail `api/drissman-openapi.maquette.yaml`. Mis à jour à chaque ajout.

## Évolutions demandées par les arbitrages fonctionnels

Origine : `ARBITRAGES-FONCTIONNELS.pdf` (v1.1) pour C-01 à C-26, réponses du 31/12/2026 pour C-27 à C-29. **Écrit** : présent dans le contrat de travail et simulé. **À venir** : écrit au lot indiqué. Aucune n'a encore reçu de réponse du backend.

| Réf. | Opération ou schéma | Pourquoi il ne convient plus | Évolution demandée | Lot | Contrat de travail |
|---|---|---|---|---|---|
| C-01 | `createAssignment` | Ouvert au gérant | Réserver au super-gérant ; une affectation active par moniteur | 3 | À venir |
| C-02 | `setInstructorAvailability` | Réservé au gérant | Écriture par le moniteur pour lui-même | 5 | À venir |
| C-03 | `LessonCreate.meetingPoint` | Toujours obligatoire | Facultatif | 5 | À venir |
| C-04 | Aucune opération | Comptes du personnel non prévus | Provisionnement par le super-gérant, à définir avec le Kernel | 6 | À venir |
| C-05 | `OfferInput.totalPrice`, `examFeeIncluded` | Total fourni par le client | Total calculé par le serveur ; indicateur sans objet | 4 | À venir |
| C-06 | `ExamEligibility.accountCompliant` | Sens non précisé | Vrai seulement si le solde est nul | 11 | À venir |
| C-07 | `assignInstructor`, `Enrollment.instructor` | Lien permanent supprimé | Retrait | 3 | À venir |
| C-08 | `Lesson`, `LessonCreate` | Type de séance absent | Distinguer séance ordinaire et synthèse | 9 | À venir |
| C-09 | `Evaluation` | Auteur absent | Ajouter le moniteur | 9 | À venir |
| C-10 | Aucune opération | Liste des élèves d'un moniteur absente | Lecture fondée sur ses séances | 3 | À venir |
| C-11 | `decideAbsence`, états de `AbsenceReport` | Le justificatif n'est plus jugé | Retrait | 5 | À venir |
| C-12 | `listAbsenceReports`, `downloadJustification` | Ouverts au secrétaire | Retirer le secrétaire | 5 | À venir |
| C-13 | `reportAbsence` | Pas de décision sur l'absence du moniteur | Demande du moniteur et décision du gérant | 5 | À venir |
| C-14 | `cancelLesson`, `Lesson` | Origine de l'annulation absente | Conserver l'origine : élève ou auto-école | 5 | À venir |
| C-15 | Aucune opération | Disponibilités de l'élève absentes | Écriture par l'élève, lecture par le gérant, avertissement à la planification | 5 | À venir |
| C-16 | `Evaluation`, `EvaluationInput`, `EvaluationCorrection` | Barème 5 / 8 / 7, avec un minimum par axe | Barème 6 / 8 / 6 ; `thresholdsMet` : total d'au moins 12/20, sans minimum par axe | 2 | **Écrit** |
| C-17 | `TheoryProgress` | Examen blanc non visible | Refléter les deux conditions de validation | 8 | À venir |
| C-18 | `Payment`, `Receivable`, `SiteDashboard` | Ni nom sur le paiement, ni solde par élève | Rendre ces données lisibles pour le site | 4 | À venir |
| C-19 | `createVehicle`, `updateVehicle` | Réservés au gérant | Réserver au super-gérant | 3 | À venir |
| C-20 | `Vehicle` | Ni état, ni transfert, ni désactivation | Ajouter ces notions et la flotte de l'organisation | 3 | À venir |
| C-21 | `createVehicleUnavailability` | Indisponibilités non listables | Ajouter leur lecture | 3 | À venir |
| C-22 | `OrganizationDecision.reason` | Toujours obligatoire | Facultatif pour `APPROVE` | 6 | À venir |
| C-23 | `Organization` | Pas d'historique des décisions | Ajouter sa lecture | 6 | À venir |
| C-24 | `Commission` | Liée au paiement et au hors taxes | Lier à la souscription ; prix total, taux appliqué | 7 | À venir |
| C-25 | `CommissionSchedule` | Taux unique | Taux général et taux par auto-école | 7 | À venir |
| C-26 | Aucune opération | Règlements de commission absents | Règlements, solde et historique | 7 | À venir |
| C-27 | `createEvaluation` | Notes refusées avant la fin de la séance | Accepter une séance en cours ; code `LESSON_NOT_STARTED` au lieu de `LESSON_NOT_COMPLETED` | 2 | **Écrit** |
| C-28 | `refuseEnrollment`, `requestRefund`, `decideRefund` | Rien ne relie un refus à un remboursement | Ouvrir un remboursement quand l'inscription refusée a été payée | 4, 10 | À venir |
| C-29 | `OfferInput.installments`, `createPayment` | Premier versement libre | Refuser un premier versement inférieur à la commission | 7 | À venir |

**À confirmer avant d'être considéré comme définitif** : C-11 dépend de l'effet d'un justificatif tardif (P-12) ; C-27 ne dit pas encore si les notes restent possibles après la clôture (N-08, accepté en attendant).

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

Résultat au 31/12/2026 (vérifié aussi par `tests/maquette-contract.test.ts`, qui refuse tout ajout non marqué et tout écart non justifié) :

```diff
--- docs/api/drissman-openapi.yaml
+++ docs/api/drissman-openapi.maquette.yaml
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
@@ -5634,7 +5856,10 @@
       tags:
       - Formation pratique
       operationId: createEvaluation
-      summary: Évaluer une séance réalisée
+      summary: Évaluer une séance démarrée
+      # ÉCART ARBITRÉ : C-27 : notes saisies pendant la séance (P-09, 31/12/2026)
+      x-maquette-changed:
+        summary: 'C-27 : notes saisies pendant la séance (P-09, 31/12/2026)'
       x-phase: APRES_MVP
       x-actors:
       - MONITEUR
@@ -5670,7 +5895,10 @@
         '404':
           $ref: '#/components/responses/E404'
         '409':
-          description: 'Conflit avec l’état actuel. Codes : `LESSON_NOT_COMPLETED`, `EVALUATION_ALREADY_EXISTS`.'
+          description: 'Conflit avec l’état actuel. Codes : `LESSON_NOT_STARTED`, `EVALUATION_ALREADY_EXISTS`.'
+          # ÉCART ARBITRÉ : C-27 : la séance doit seulement être démarrée
+          x-maquette-changed:
+            description: 'C-27 : la séance doit seulement être démarrée'
           content:
             application/problem+json:
               schema:
@@ -7203,6 +7431,33 @@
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
@@ -7248,6 +7503,85 @@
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
@@ -7343,6 +7677,24 @@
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
@@ -7461,6 +7813,53 @@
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
@@ -8289,6 +8688,10 @@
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
@@ -10197,7 +10600,10 @@
           type: number
           format: double
           minimum: 0
-          maximum: 5
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         traffic:
           type: number
           format: double
@@ -10207,10 +10613,16 @@
           type: number
           format: double
           minimum: 0
-          maximum: 7
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         observations:
           type: string
-      description: Connaissance du véhicule /5, circulation /8, créneau /7.
+      description: Connaissance du véhicule /6, circulation /8, créneau /6.
+      # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+      x-maquette-changed:
+        description: 'C-16 : barème 6 / 8 / 6 (décision 7)'
     EvaluationCorrection:
       type: object
       required:
@@ -10223,7 +10635,10 @@
           type: number
           format: double
           minimum: 0
-          maximum: 5
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         traffic:
           type: number
           format: double
@@ -10233,7 +10648,10 @@
           type: number
           format: double
           minimum: 0
-          maximum: 7
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         observations:
           type: string
         reason:
@@ -10264,7 +10682,10 @@
           type: number
           format: double
           minimum: 0
-          maximum: 5
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         traffic:
           type: number
           format: double
@@ -10274,7 +10695,10 @@
           type: number
           format: double
           minimum: 0
-          maximum: 7
+          maximum: 6
+          # ÉCART ARBITRÉ : C-16 : barème 6 / 8 / 6 (décision 7)
+          x-maquette-changed:
+            maximum: 'C-16 : barème 6 / 8 / 6 (décision 7)'
         total:
           type: number
           format: double
@@ -10285,7 +10709,10 @@
         evaluatedAt:
           type: string
           format: date-time
-      description: 'total est calculé par le serveur. Seuils : 12/20 et 2,5 / 4 / 3,5 par axe.'
+      description: 'total est calculé par le serveur. thresholdsMet : total d’au moins 12/20, sans minimum par axe.'
+      # ÉCART ARBITRÉ : C-16 : seul le total compte (P-08, 31/12/2026)
+      x-maquette-changed:
+        description: 'C-16 : seul le total compte (P-08, 31/12/2026)'
     OpinionCreate:
       type: object
       required:
```

## Règles pour un ajout

- Commentaire `# AJOUT MAQUETTE : <écran> – <raison>` et propriété `x-maquette-added: true` (pour une valeur d'énumération ajoutée, la propriété se pose sur le schéma qui la porte).
- Une opération ajoutée porte aussi `x-phase`, sinon elle n'est pas simulée dans les tests.
- Puis `npm run generate:api`, simulation dans le faux Kernel, et une ligne dans le tableau ci-dessus.

## Règles pour un écart arbitré

- Réservé à une décision validée. La propriété `x-maquette-changed` se pose sur l'objet qui contient la clé modifiée ou supprimée : `x-maquette-changed: { maximum: 'C-16 : raison' }`.
- Commentaire `# ÉCART ARBITRÉ : …` au-dessus, et une ligne dans le tableau des évolutions. Le test refuse une raison sans référence, un écart déclaré mais sans effet, et une référence absente du tableau.
