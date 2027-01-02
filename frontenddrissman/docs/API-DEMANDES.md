# Demandes à l'équipe backend (mode maquette)

Écart entre le contrat officiel `api/drissman-openapi.yaml` (1.0.0-rc.1) et le contrat de travail `api/drissman-openapi.maquette.yaml`. Mis à jour à chaque ajout.

## Évolutions demandées par les arbitrages fonctionnels

Origine : `ARBITRAGES-FONCTIONNELS.pdf` (v1.1) pour C-01 à C-26, réponses du 31/12/2026 pour C-27 à C-29. **Écrit** : présent dans le contrat de travail et simulé. **À venir** : écrit au lot indiqué. Aucune n'a encore reçu de réponse du backend.

| Réf. | Opération ou schéma | Pourquoi il ne convient plus | Évolution demandée | Lot | Contrat de travail |
|---|---|---|---|---|---|
| C-01 | `createAssignment` | Ouvert au gérant | Réserver au super-gérant ; une affectation active par moniteur, sinon 409 `INSTRUCTOR_ALREADY_ASSIGNED` | 3 | **Écrit** |
| C-02 | `setInstructorAvailability` | Réservé au gérant | Écriture par le moniteur pour lui-même ; le gérant lit (P-01) | 5 | **Écrit** |
| C-03 | `LessonCreate.meetingPoint` | Toujours obligatoire | Facultatif, à la création comme à la lecture | 5 | **Écrit** |
| C-04 | Aucune opération | Comptes du personnel non prévus | Provisionnement par le super-gérant, à définir avec le Kernel | 6 | À venir |
| C-05 | `OfferInput.totalPrice`, `examFeeIncluded` | Total fourni par le client | Total calculé par le serveur : les deux champs sortent d'`OfferInput`, `examFeeIncluded` sort aussi d'`Offer` et de `PublicOffer`. `Contract.trainingPrice` ajouté, pour distinguer formation et frais d'examen | 4 | **Écrit** |
| C-06 | `ExamEligibility.accountCompliant` | Sens non précisé | Vrai seulement si le solde est nul | 11 | À venir |
| C-07 | `assignInstructor`, `Enrollment.instructor` | Lien permanent supprimé | Retrait, avec le schéma `InstructorAssignment` | 3 | **Écrit** |
| C-08 | `Lesson`, `LessonCreate` | Type de séance absent | Distinguer séance ordinaire et synthèse | 9 | À venir |
| C-09 | `Evaluation` | Auteur absent | Ajouter le moniteur | 9 | À venir |
| C-10 | Aucune opération | Liste des élèves d'un moniteur absente | Lecture fondée sur ses séances : `GET /me/students` (`listMyStudents`) | 3 | **Écrit** |
| C-11 | `decideAbsence`, états de `AbsenceReport` | Le justificatif n'est plus jugé | Retrait de l'opération, du type `JUSTIFIED`, des états `JUSTIFIED` et `JUSTIFICATION_REJECTED` et du code `JUSTIFICATION_NOT_SUBMITTED`. Un justificatif tardif ne rend aucune heure (P-12) | 5 | **Écrit** |
| C-12 | `listAbsenceReports`, `downloadJustification` | Ouverts au secrétaire | Retirer le secrétaire | 5 | **Écrit** |
| C-13 | `reportAbsence` | Pas de décision sur l'absence du moniteur | Demande du moniteur sur une période et décision du gérant (P-14) : `GET` et `POST /me/absence-requests`, `GET /sites/{siteId}/instructor-absences`, `POST /instructor-absences/{instructorAbsenceId}/decisions`, dépôt et lecture du justificatif. `reportAbsence` ne sert plus qu'à l'élève | 5 | **Écrit** |
| C-14 | `cancelLesson`, `Lesson` | Origine de l'annulation absente | Conserver l'origine : élève ou auto-école. `origin` obligatoire à l'annulation ; `Lesson.cancellationOrigin`, `cancellationReason` (jamais envoyé au moniteur) | 5 | **Écrit** |
| C-15 | Aucune opération | Disponibilités de l'élève absentes | Écriture par l'élève, lecture par le gérant, avertissement à la planification : `GET` et `PUT /me/availability`, `GET /enrollments/{enrollmentId}/availability`, `GET /sites/{siteId}/planning-warnings` (dimanche, plages de l'élève et du moniteur, demande en attente) | 5 | **Écrit** |
| C-16 | `Evaluation`, `EvaluationInput`, `EvaluationCorrection` | Barème 5 / 8 / 7, avec un minimum par axe | Barème 6 / 8 / 6 ; `thresholdsMet` : total d'au moins 12/20, sans minimum par axe | 2 | **Écrit** |
| C-17 | `TheoryProgress` | Examen blanc non visible | Refléter les deux conditions de validation | 8 | À venir |
| C-18 | `Payment`, `Receivable`, `SiteDashboard` | Ni nom sur le paiement, ni solde par élève | Rendre ces données lisibles pour le site : `Payment.student`, `offerName`, `installmentRank` ; `GET /sites/{siteId}/balances` (`listSiteBalances`) ; `SiteDashboard.unsettledStudents`, `outstandingAmount` | 4 | **Écrit** |
| C-19 | `createVehicle`, `updateVehicle` | Réservés au gérant | Réserver au super-gérant | 3 | **Écrit** |
| C-20 | `Vehicle` | Ni état, ni transfert, ni désactivation | Ajouter ces notions et la flotte de l'organisation | 3 | **Écrit en partie** : flotte (`GET /organizations/{organizationId}/vehicles`). État, transfert et désactivation attendent P-15 |
| C-21 | `createVehicleUnavailability` | Indisponibilités non listables | Ajouter leur lecture : `GET /vehicles/{vehicleId}/unavailabilities` | 3 | **Écrit** |
| C-22 | `OrganizationDecision.reason` | Toujours obligatoire | Facultatif pour `APPROVE` | 6 | À venir |
| C-23 | `Organization` | Pas d'historique des décisions | Ajouter sa lecture | 6 | À venir |
| C-24 | `Commission` | Liée au paiement et au hors taxes | Lier à la souscription ; prix total, taux appliqué | 7 | À venir |
| C-25 | `CommissionSchedule` | Taux unique | Taux général et taux par auto-école | 7 | À venir |
| C-26 | Aucune opération | Règlements de commission absents | Règlements, solde et historique | 7 | À venir |
| C-27 | `createEvaluation` | Notes refusées avant la fin de la séance | Accepter une séance en cours ; code `LESSON_NOT_STARTED` au lieu de `LESSON_NOT_COMPLETED` | 2 | **Écrit** |
| C-28 | `refuseEnrollment`, `requestRefund`, `decideRefund` | Rien ne relie un refus à un remboursement | Ouvrir un remboursement quand l'inscription refusée a été payée ; `Payment.refund` le rend lisible ; plus de paiement après un refus (409 `INVALID_STATUS_TRANSITION`) | 4, 10 | **Écrit en partie** : ouverture et lecture. Décision et versement au lot 10 (N-09) |
| C-30 | `reportAbsence`, `AbsenceReport` | Heures rendues dès que l'élève prévient 24 h avant | Rendues seulement avec un justificatif déposé dans les 48 h (P-11) ; sinon, geste motivé du gérant : `POST /absence-reports/{absenceReportId}/restitution` (`restoreAbsenceMinutes`), avec auteur, date et motif (P-12) | 5 | **Écrit** |
| C-31 | `AbsenceReport`, `Lesson` | L'élève ne peut pas relire son signalement ; le moniteur ignore si un justificatif existe | `GET /lessons/{lessonId}/absence` (`getLessonAbsence`) ; `Lesson.absenceReportedAt` et `justificationProvided`, sans document ni explication (P-13) | 5 | **Écrit** |
| C-29 | `OfferInput.installments`, `createPayment` | Premier versement libre | Refuser un premier versement inférieur à la commission | 7 | À venir |

**À confirmer avant d'être considéré comme définitif** : C-27 ne dit pas encore si les notes restent possibles après la clôture (N-08, accepté en attendant).

## Ajouts au contrat de travail

| Écran | Opération ou champ | Justification | Priorité (MVP / souhaitable / plus tard) |
|---|---|---|---|
| Accueil (05) | `GET /public/sites` : paramètres `minRating`, `verified`, `installments` | Filtres « Note minimale », « Établissement vérifié », « Paiement échelonné » | MVP |
| Accueil (05) | `PublicSiteSummary.photoUrl` | Photo sur chaque carte | MVP |
| Accueil (05) | `PublicSiteSummary.startingPrice` | « À partir de … FCFA » | MVP |
| Accueil (05) | `GET /public/offers` (`listPublicOffers`) | Onglet « Offres » et son compteur | MVP |
| Accueil (05) | `GET /public/locations` (`listPublicLocations`), schéma `PublicLocation` | Listes « Ville » et « Quartier » | MVP |
| Recherche (10) | `GET /public/sites` : `licenceCategories`, `maxPrice`, `openNow` ; valeurs de `sort` : `relevance`, `distance`, `rating`, `price` | Filtres et tri de la recherche | MVP |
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
@@ -262,6 +262,197 @@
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
+  # AJOUT MAQUETTE : C-10 : élèves d’un moniteur, déduits de ses séances (décision 4)
+  /api/v1/me/students:
+    x-maquette-added: true
+    get:
+      tags:
+      - Planning et flotte
+      operationId: listMyStudents
+      summary: Consulter mes élèves
+      description: Une ligne par inscription ayant au moins une séance avec le moniteur connecté, quelle que soit sa date.
+      x-phase: MVP
+      x-actors:
+      - MONITEUR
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
+                $ref: '#/components/schemas/InstructorStudentPage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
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
@@ -332,6 +523,52 @@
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
@@ -947,10 +1184,13 @@
       - Organisation et accès
       operationId: createAssignment
       summary: Affecter un membre du personnel
-      description: Seul le super-gérant peut nommer un GERANT.
+      description: Réservé au super-gérant. Un moniteur n’a qu’une affectation active, sur un seul site.
+      # ÉCART ARBITRÉ : C-01 : affectations réservées au super-gérant (décision 1)
+      x-maquette-changed:
+        description: 'C-01 : un moniteur n’a qu’un site (décision 1)'
+        x-actors: 'C-01 : affectations réservées au super-gérant (décision 1)'
       x-phase: MVP
       x-actors:
-      - GERANT
       - SUPER_GERANT
       x-requirements:
       - SG-003
@@ -985,7 +1225,10 @@
         '404':
           $ref: '#/components/responses/E404'
         '409':
-          description: 'Conflit avec l’état actuel. Codes : `ASSIGNMENT_ALREADY_EXISTS`.'
+          description: 'Conflit avec l’état actuel. Codes : `ASSIGNMENT_ALREADY_EXISTS`, `INSTRUCTOR_ALREADY_ASSIGNED`.'
+          # ÉCART ARBITRÉ : C-01 : refus d’une seconde affectation active d’un moniteur (décision 1)
+          x-maquette-changed:
+            description: 'C-01 : refus d’une seconde affectation active d’un moniteur (décision 1)'
           content:
             application/problem+json:
               schema:
@@ -2191,6 +2434,13 @@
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
@@ -2347,11 +2597,14 @@
               schema:
                 $ref: '#/components/schemas/Problem'
   /api/v1/enrollments/{enrollmentId}/refusal:
+    # ÉCART ARBITRÉ : C-28 : un refus après paiement ouvre un remboursement (réponse du 31/12/2026) ; montant et validation : N-09
     post:
+      x-maquette-changed:
+        summary: 'C-28 : un refus après paiement ouvre un remboursement (réponse du 31/12/2026)'
       tags:
       - Inscription
       operationId: refuseEnrollment
-      summary: Refuser une inscription
+      summary: Refuser une inscription ; ouvre un remboursement « REQUESTED » par paiement confirmé
       x-phase: MVP
       x-actors:
       - GERANT
@@ -2394,50 +2647,9 @@
               schema:
                 $ref: '#/components/schemas/Problem'
   /api/v1/enrollments/{enrollmentId}/instructor:
-    put:
-      tags:
-      - Inscription
-      operationId: assignInstructor
-      summary: Affecter un moniteur à l’élève
-      x-phase: MVP
-      x-actors:
-      - GERANT
-      x-requirements:
-      - GER-002
-      parameters:
-      - name: enrollmentId
-        in: path
-        required: true
-        schema:
-          type: string
-          format: uuid
-      requestBody:
-        required: true
-        content:
-          application/json:
-            schema:
-              $ref: '#/components/schemas/InstructorAssignment'
-      responses:
-        '200':
-          description: Succès.
-          content:
-            application/json:
-              schema:
-                $ref: '#/components/schemas/Enrollment'
-        '400':
-          $ref: '#/components/responses/E400'
-        '401':
-          $ref: '#/components/responses/E401'
-        '403':
-          $ref: '#/components/responses/E403'
-        '404':
-          $ref: '#/components/responses/E404'
-        '422':
-          description: 'Règle métier non respectée. Codes : `INSTRUCTOR_NOT_QUALIFIED`.'
-          content:
-            application/problem+json:
-              schema:
-                $ref: '#/components/schemas/Problem'
+    # ÉCART ARBITRÉ : C-07 : `assignInstructor` retiré, aucun moniteur permanent (décision 4)
+    x-maquette-changed:
+      put: 'C-07 : aucun moniteur permanent (décision 4)'
   /api/v1/enrollments/{enrollmentId}/contract:
     get:
       tags:
@@ -2895,7 +3107,10 @@
           $ref: '#/components/responses/E403'
         '404':
           $ref: '#/components/responses/E404'
+    # ÉCART ARBITRÉ : C-28 : une inscription refusée ne se paie plus
     post:
+      x-maquette-changed:
+        responses/409/description: 'C-28 : une inscription refusée ne se paie plus'
       tags:
       - Finance
       operationId: createPayment
@@ -2936,7 +3151,7 @@
         '404':
           $ref: '#/components/responses/E404'
         '409':
-          description: 'Conflit avec l’état actuel. Codes : `INSTALLMENT_ALREADY_PAID`.'
+          description: 'Conflit avec l’état actuel. Codes : `INSTALLMENT_ALREADY_PAID`, `INVALID_STATUS_TRANSITION`.'
           content:
             application/problem+json:
               schema:
@@ -3115,6 +3330,49 @@
           $ref: '#/components/responses/E403'
         '404':
           $ref: '#/components/responses/E404'
+  # AJOUT MAQUETTE : C-18 : solde par élève (décision 8) ; une ligne par inscription soumise et non refusée
+  /api/v1/sites/{siteId}/balances:
+    x-maquette-added: true
+    get:
+      tags:
+      - Finance
+      operationId: listSiteBalances
+      summary: Suivre le solde de chaque élève
+      x-phase: APRES_MVP
+      x-actors:
+      - GERANT
+      - SUPER_GERANT
+      x-requirements:
+      - GER-007
+      parameters:
+      - name: siteId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: unsettledOnly
+        in: query
+        required: false
+        schema:
+          type: boolean
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/SiteBalancePage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
   /api/v1/enrollments/{enrollmentId}/invoices:
     get:
       tags:
@@ -3590,6 +3848,155 @@
             application/problem+json:
               schema:
                 $ref: '#/components/schemas/Problem'
+  /api/v1/sites/{siteId}/planning-warnings:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-15 : avertissements distincts des conflits (décisions 1 et 6, P-02)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: getPlanningWarnings
+      summary: Connaître les avertissements avant de planifier
+      description: Aucun avertissement n’empêche de planifier. Les conflits restent signalés par `SCHEDULE_CONFLICT`.
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      x-requirements:
+      - GER-009
+      parameters:
+      - name: siteId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: enrollmentId
+        in: query
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: instructorId
+        in: query
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: startsAt
+        in: query
+        required: true
+        schema:
+          type: string
+          format: date-time
+      - name: endsAt
+        in: query
+        required: true
+        schema:
+          type: string
+          format: date-time
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/PlanningWarnings'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+  /api/v1/me/availability:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-15 : plages habituelles de l’élève (décision 6)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: getMyAvailability
+      summary: Lire mes plages habituelles
+      x-phase: MVP
+      x-actors:
+      - ELEVE
+      x-requirements:
+      - ELV-013
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/StudentAvailability'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+    # AJOUT MAQUETTE : C-15 : plages habituelles de l’élève (décision 6)
+    put:
+      tags:
+      - Planning et flotte
+      operationId: setMyAvailability
+      summary: Définir mes plages habituelles
+      x-phase: MVP
+      x-actors:
+      - ELEVE
+      x-requirements:
+      - ELV-013
+      requestBody:
+        required: true
+        content:
+          application/json:
+            schema:
+              $ref: '#/components/schemas/StudentAvailability'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/StudentAvailability'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+  /api/v1/enrollments/{enrollmentId}/availability:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-15 : lecture par le gérant de son site (décision 6)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: getStudentAvailability
+      summary: Lire les plages habituelles d’un élève
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      x-requirements:
+      - GER-008
+      parameters:
+      - name: enrollmentId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/StudentAvailability'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
   /api/v1/me/lessons:
     get:
       tags:
@@ -3680,20 +4087,24 @@
         '404':
           $ref: '#/components/responses/E404'
   /api/v1/lessons/{lessonId}/absence-reports:
+    # ÉCART ARBITRÉ : C-13 : l’absence du moniteur passe par une demande ; C-30 : heures rendues si 24 h et justificatif (P-11)
     post:
+      x-maquette-changed:
+        description: 'C-30 : heures rendues si l’élève prévient 24 h avant et fournit un justificatif (P-11)'
+        x-actors: 'C-13 : l’absence du moniteur passe par une demande (décision 5, P-14)'
+        x-pending-decision: 'C-30 : règle arbitrée (P-11, P-12)'
       tags:
       - Planning et flotte
       operationId: reportAbsence
       summary: Prévenir d’une absence
-      description: L’élève prévient au moins 24 h avant, sinon il a 48 h pour déposer un justificatif (RM-ELV-003).
+      description: La retenue prévue par l’offre s’applique. Elle est rendue si l’élève a prévenu au moins 24 h avant et dépose un justificatif dans les 48 h.
       x-phase: MVP
       x-actors:
       - ELEVE
-      - MONITEUR
       x-requirements:
       - ELV-015
       - GER-010
-      x-pending-decision: 'Signalement à temps : séance CANCELLED et minutes rendues ; sinon ABSENT.'
+      x-pending-decision: 'Signalement à temps : séance CANCELLED ; sinon ABSENT.'
       parameters:
       - name: lessonId
         in: path
@@ -3729,6 +4140,44 @@
             application/problem+json:
               schema:
                 $ref: '#/components/schemas/Problem'
+  /api/v1/lessons/{lessonId}/absence:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-31 : relire un signalement (décision 5)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: getLessonAbsence
+      summary: Lire l’absence de l’élève à une séance
+      description: L’élève retrouve son signalement ; le moniteur n’y a pas accès (P-13).
+      x-phase: MVP
+      x-actors:
+      - ELEVE
+      - GERANT
+      x-requirements:
+      - ELV-015
+      - GER-010
+      parameters:
+      - name: lessonId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/AbsenceReport'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
   /api/v1/absence-reports/{absenceReportId}/documents:
     post:
       tags:
@@ -3777,8 +4226,59 @@
                 $ref: '#/components/schemas/Problem'
         '502':
           $ref: '#/components/responses/E502'
+  /api/v1/absence-reports/{absenceReportId}/restitution:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-30 : geste exceptionnel du gérant (P-12)
+    post:
+      tags:
+      - Planning et flotte
+      operationId: restoreAbsenceMinutes
+      summary: Rendre exceptionnellement les heures
+      description: Geste du gérant, qui rend toutes les minutes encore retenues pour la séance, une seule fois, avec un motif conservé.
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      x-requirements:
+      - GER-010
+      parameters:
+      - name: absenceReportId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      requestBody:
+        required: true
+        content:
+          application/json:
+            schema:
+              $ref: '#/components/schemas/Reason'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/AbsenceReport'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+        '409':
+          description: 'Conflit avec l’état actuel. Codes : `NOTHING_TO_RESTORE`.'
+          content:
+            application/problem+json:
+              schema:
+                $ref: '#/components/schemas/Problem'
   /api/v1/absence-reports/{absenceReportId}/document:
+    # ÉCART ARBITRÉ : C-12 : le secrétaire n’intervient pas dans les absences (décision 5)
     get:
+      x-maquette-changed:
+        x-actors: 'C-12 : le secrétaire n’intervient pas dans les absences (décision 5)'
       tags:
       - Planning et flotte
       operationId: downloadJustification
@@ -3786,7 +4286,6 @@
       x-phase: MVP
       x-actors:
       - ELEVE
-      - SECRETAIRE
       - GERANT
       x-requirements:
       - SEC-003
@@ -3817,14 +4316,17 @@
         '502':
           $ref: '#/components/responses/E502'
   /api/v1/sites/{siteId}/absence-reports:
+    # ÉCART ARBITRÉ : C-12 : le secrétaire n’intervient pas dans les absences (décision 5)
     get:
+      x-maquette-changed:
+        parameters: 'C-11 : états de décision retirés du filtre (décision 5, P-12)'
+        x-actors: 'C-12 : le secrétaire n’intervient pas dans les absences (décision 5)'
       tags:
       - Planning et flotte
       operationId: listAbsenceReports
       summary: Lister les absences signalées
       x-phase: MVP
       x-actors:
-      - SECRETAIRE
       - GERANT
       x-requirements:
       - GER-010
@@ -3845,8 +4347,6 @@
           - RECORDED
           - AWAITING_JUSTIFICATION
           - JUSTIFICATION_SUBMITTED
-          - JUSTIFIED
-          - JUSTIFICATION_REJECTED
       - $ref: '#/components/parameters/Page'
       - $ref: '#/components/parameters/Size'
       - $ref: '#/components/parameters/Sort'
@@ -3866,52 +4366,14 @@
         '404':
           $ref: '#/components/responses/E404'
   /api/v1/absence-reports/{absenceReportId}/decisions:
-    post:
-      tags:
-      - Planning et flotte
-      operationId: decideAbsence
-      summary: Accepter ou refuser un justificatif
-      x-phase: MVP
-      x-actors:
-      - SECRETAIRE
-      x-requirements:
-      - SEC-003
-      parameters:
-      - name: absenceReportId
-        in: path
-        required: true
-        schema:
-          type: string
-          format: uuid
-      requestBody:
-        required: true
-        content:
-          application/json:
-            schema:
-              $ref: '#/components/schemas/AbsenceDecision'
-      responses:
-        '200':
-          description: Succès.
-          content:
-            application/json:
-              schema:
-                $ref: '#/components/schemas/AbsenceReport'
-        '400':
-          $ref: '#/components/responses/E400'
-        '401':
-          $ref: '#/components/responses/E401'
-        '403':
-          $ref: '#/components/responses/E403'
-        '404':
-          $ref: '#/components/responses/E404'
-        '409':
-          description: 'Conflit avec l’état actuel. Codes : `JUSTIFICATION_NOT_SUBMITTED`.'
-          content:
-            application/problem+json:
-              schema:
-                $ref: '#/components/schemas/Problem'
+    # ÉCART ARBITRÉ : C-11 : `decideAbsence` retiré, personne ne juge un justificatif (décision 5, P-12)
+    x-maquette-changed:
+      post: 'C-11 : personne ne juge un justificatif (décision 5, P-12)'
   /api/v1/lessons/{lessonId}/cancellation:
+    # ÉCART ARBITRÉ : C-14 : l’origine de l’annulation est conservée (décision 5)
     post:
+      x-maquette-changed:
+        requestBody: 'C-14 : origine de l’annulation (décision 5)'
       tags:
       - Planning et flotte
       operationId: cancelLesson
@@ -3934,7 +4396,7 @@
         content:
           application/json:
             schema:
-              $ref: '#/components/schemas/Reason'
+              $ref: '#/components/schemas/LessonCancellation'
       responses:
         '200':
           description: Succès.
@@ -4188,14 +4650,17 @@
           $ref: '#/components/responses/E403'
         '404':
           $ref: '#/components/responses/E404'
+    # ÉCART ARBITRÉ : C-02 : le moniteur saisit ses plages ; le gérant les consulte (décision 1, P-01)
     put:
+      x-maquette-changed:
+        x-actors: 'C-02 : le moniteur saisit ses plages, le gérant les consulte (décision 1, P-01)'
       tags:
       - Planning et flotte
       operationId: setInstructorAvailability
       summary: Définir les plages d’un moniteur sur un site
       x-phase: MVP
       x-actors:
-      - GERANT
+      - MONITEUR
       x-requirements:
       - GER-002
       parameters:
@@ -4265,6 +4730,286 @@
           $ref: '#/components/responses/E403'
         '404':
           $ref: '#/components/responses/E404'
+  /api/v1/me/absence-requests:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: listMyAbsenceRequests
+      summary: Suivre mes demandes d’absence
+      x-phase: MVP
+      x-actors:
+      - MONITEUR
+      x-requirements:
+      - GER-010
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
+                $ref: '#/components/schemas/InstructorAbsencePage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    post:
+      tags:
+      - Planning et flotte
+      operationId: requestInstructorAbsence
+      summary: Demander une absence sur une période
+      x-phase: MVP
+      x-actors:
+      - MONITEUR
+      x-requirements:
+      - GER-010
+      parameters:
+      - $ref: '#/components/parameters/IdempotencyKey'
+      requestBody:
+        required: true
+        content:
+          application/json:
+            schema:
+              $ref: '#/components/schemas/UnavailabilityCreate'
+      responses:
+        '201':
+          description: Ressource créée.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/InstructorAbsence'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+  /api/v1/sites/{siteId}/instructor-absences:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: listInstructorAbsences
+      summary: Lister les absences des moniteurs du site
+      description: Demandes en attente d’abord, puis les plus récentes. Comprend les absences déclarées par le gérant.
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      x-requirements:
+      - GER-002
+      - GER-010
+      parameters:
+      - name: siteId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: instructorId
+        in: query
+        required: false
+        schema:
+          type: string
+          format: uuid
+      - name: status
+        in: query
+        required: false
+        schema:
+          $ref: '#/components/schemas/InstructorAbsenceStatus'
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      - $ref: '#/components/parameters/Sort'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/InstructorAbsencePage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+  /api/v1/instructor-absences/{instructorAbsenceId}/decisions:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    post:
+      tags:
+      - Planning et flotte
+      operationId: decideInstructorAbsence
+      summary: Accepter ou refuser une demande d’absence
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      x-requirements:
+      - GER-010
+      parameters:
+      - name: instructorAbsenceId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      requestBody:
+        required: true
+        content:
+          application/json:
+            schema:
+              $ref: '#/components/schemas/InstructorAbsenceDecision'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/InstructorAbsence'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+        '409':
+          description: 'Conflit avec l’état actuel. Codes : `INVALID_STATUS_TRANSITION`.'
+          content:
+            application/problem+json:
+              schema:
+                $ref: '#/components/schemas/Problem'
+  /api/v1/instructor-absences/{instructorAbsenceId}/documents:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    post:
+      tags:
+      - Planning et flotte
+      operationId: uploadInstructorJustification
+      summary: Joindre un justificatif à ma demande
+      x-phase: MVP
+      x-actors:
+      - MONITEUR
+      x-requirements:
+      - GER-010
+      x-kernel-dependency: Fichiers
+      parameters:
+      - name: instructorAbsenceId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      requestBody:
+        required: true
+        content:
+          multipart/form-data:
+            schema:
+              $ref: '#/components/schemas/FileUpload'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/InstructorAbsence'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+        '502':
+          $ref: '#/components/responses/E502'
+  /api/v1/instructor-absences/{instructorAbsenceId}/document:
+    x-maquette-added: true
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    get:
+      tags:
+      - Planning et flotte
+      operationId: downloadInstructorJustification
+      summary: Ouvrir le justificatif d’un moniteur
+      x-phase: MVP
+      x-actors:
+      - MONITEUR
+      - GERANT
+      x-requirements:
+      - GER-010
+      x-kernel-dependency: Fichiers
+      parameters:
+      - name: instructorAbsenceId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/octet-stream:
+              schema:
+                type: string
+                format: binary
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
+        '502':
+          $ref: '#/components/responses/E502'
+  # AJOUT MAQUETTE : C-20 : flotte de tous les sites de l’organisation (décision 9) ; état, transfert et désactivation attendent P-15
+  /api/v1/organizations/{organizationId}/vehicles:
+    x-maquette-added: true
+    get:
+      tags:
+      - Planning et flotte
+      operationId: listOrganizationVehicles
+      summary: Lister les véhicules de mon organisation
+      x-phase: MVP
+      x-actors:
+      - SUPER_GERANT
+      parameters:
+      - name: organizationId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      - $ref: '#/components/parameters/Sort'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/VehiclePage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
   /api/v1/sites/{siteId}/vehicles:
     get:
       tags:
@@ -4308,9 +5053,12 @@
       - Planning et flotte
       operationId: createVehicle
       summary: Enregistrer un véhicule
+      # ÉCART ARBITRÉ : C-19 : parc administré par le super-gérant (décision 9)
+      x-maquette-changed:
+        x-actors: 'C-19 : parc administré par le super-gérant (décision 9)'
       x-phase: MVP
       x-actors:
-      - GERANT
+      - SUPER_GERANT
       x-requirements:
       - GER-012
       parameters:
@@ -4353,9 +5101,12 @@
       - Planning et flotte
       operationId: updateVehicle
       summary: Modifier un véhicule
+      # ÉCART ARBITRÉ : C-19 : parc administré par le super-gérant (décision 9)
+      x-maquette-changed:
+        x-actors: 'C-19 : parc administré par le super-gérant (décision 9)'
       x-phase: MVP
       x-actors:
-      - GERANT
+      - SUPER_GERANT
       x-requirements:
       - GER-012
       parameters:
@@ -4428,6 +5179,49 @@
         '404':
           $ref: '#/components/responses/E404'
   /api/v1/vehicles/{vehicleId}/unavailabilities:
+    # AJOUT MAQUETTE : C-21 : lire les indisponibilités d’un véhicule (décision 9)
+    get:
+      x-maquette-added: true
+      tags:
+      - Planning et flotte
+      operationId: listVehicleUnavailabilities
+      summary: Lister les indisponibilités d’un véhicule
+      description: De la plus proche à la plus lointaine. `from` écarte celles qui sont terminées à cet instant.
+      x-phase: MVP
+      x-actors:
+      - GERANT
+      - SUPER_GERANT
+      parameters:
+      - name: vehicleId
+        in: path
+        required: true
+        schema:
+          type: string
+          format: uuid
+      - name: from
+        in: query
+        required: false
+        schema:
+          type: string
+          format: date-time
+      - $ref: '#/components/parameters/Page'
+      - $ref: '#/components/parameters/Size'
+      - $ref: '#/components/parameters/Sort'
+      responses:
+        '200':
+          description: Succès.
+          content:
+            application/json:
+              schema:
+                $ref: '#/components/schemas/UnavailabilityPage'
+        '400':
+          $ref: '#/components/responses/E400'
+        '401':
+          $ref: '#/components/responses/E401'
+        '403':
+          $ref: '#/components/responses/E403'
+        '404':
+          $ref: '#/components/responses/E404'
     post:
       tags:
       - Planning et flotte
@@ -5634,7 +6428,10 @@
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
@@ -5670,7 +6467,10 @@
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
@@ -6771,6 +7571,10 @@
         '400':
           $ref: '#/components/responses/E400'
 components:
+  # ÉCART ARBITRÉ : C-07 : schéma de l’opération retirée `assignInstructor` (décision 4)
+  x-maquette-changed:
+    schemas/InstructorAssignment: 'C-07 : opération retirée (décision 4)'
+    schemas/AbsenceDecision: 'C-11 : opération retirée (décision 5, P-12)'
   securitySchemes:
     kernelJwt:
       type: http
@@ -7203,6 +8007,33 @@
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
@@ -7248,6 +8079,85 @@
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
@@ -7265,6 +8175,11 @@
           format: int32
       description: Tranche définie dans l’offre.
     PublicOffer:
+      # ÉCART ARBITRÉ : C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)
+      x-maquette-changed:
+        required: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        properties/examFeeIncluded: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        description: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
       type: object
       required:
       - id
@@ -7274,7 +8189,6 @@
       - licenceCategory
       - trainingPrice
       - examFee
-      - examFeeIncluded
       - totalPrice
       - theoryMinutes
       - practicalMinutes
@@ -7306,8 +8220,6 @@
           $ref: '#/components/schemas/Money'
         examFee:
           $ref: '#/components/schemas/Money'
-        examFeeIncluded:
-          type: boolean
         totalPrice:
           $ref: '#/components/schemas/Money'
         theoryMinutes:
@@ -7343,8 +8255,25 @@
         validUntil:
           type: string
           format: date-time
-      description: totalPrice est le montant dû à la souscription. Si examFeeIncluded est faux, examFee est un coût
-        à prévoir en plus.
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
+      description: totalPrice est le montant dû à la souscription = trainingPrice + examFee.
     PublicReview:
       type: object
       required:
@@ -7461,6 +8390,53 @@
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
@@ -7919,14 +8895,18 @@
       - OTHER
       description: Exemples du CDC ; liste à compléter.
     OfferInput:
+      # ÉCART ARBITRÉ : C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)
+      x-maquette-changed:
+        required: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        properties/examFeeIncluded: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        properties/totalPrice: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        description: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
       type: object
       required:
       - name
       - licenceCategory
       - trainingPrice
       - examFee
-      - examFeeIncluded
-      - totalPrice
       - theoryMinutes
       - practicalMinutes
       - includedServices
@@ -7946,10 +8926,6 @@
           $ref: '#/components/schemas/Money'
         examFee:
           $ref: '#/components/schemas/Money'
-        examFeeIncluded:
-          type: boolean
-        totalPrice:
-          $ref: '#/components/schemas/Money'
         taxAmount:
           allOf:
           - $ref: '#/components/schemas/Money'
@@ -8000,8 +8976,13 @@
         capacity:
           type: integer
           format: int32
-      description: La somme des installments doit être égale à totalPrice (RM-GER-001).
+      description: Le serveur calcule totalPrice = trainingPrice + examFee ; il n’accepte pas de total envoyé. La somme
+        des installments doit être égale à ce total (RM-GER-001).
     Offer:
+      # ÉCART ARBITRÉ : C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)
+      x-maquette-changed:
+        required: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
+        properties/examFeeIncluded: 'C-05 : total = formation + frais d’examen, calculé par le serveur (décision 3)'
       type: object
       required:
       - id
@@ -8013,7 +8994,6 @@
       - licenceCategory
       - trainingPrice
       - examFee
-      - examFeeIncluded
       - totalPrice
       - theoryMinutes
       - practicalMinutes
@@ -8049,8 +9029,6 @@
           $ref: '#/components/schemas/Money'
         examFee:
           $ref: '#/components/schemas/Money'
-        examFeeIncluded:
-          type: boolean
         totalPrice:
           $ref: '#/components/schemas/Money'
         taxAmount:
@@ -8259,6 +9237,9 @@
           type: string
           format: uuid
     Enrollment:
+      # ÉCART ARBITRÉ : C-07 : aucun moniteur permanent (décision 4)
+      x-maquette-changed:
+        properties/instructor: 'C-07 : aucun moniteur permanent (décision 4)'
       type: object
       required:
       - id
@@ -8289,6 +9270,10 @@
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
@@ -8297,8 +9282,6 @@
           $ref: '#/components/schemas/FileStatus'
         fileDecisionReason:
           type: string
-        instructor:
-          $ref: '#/components/schemas/PersonRef'
         createdAt:
           type: string
           format: date-time
@@ -8414,14 +9397,6 @@
         reason:
           type: string
       description: reason est obligatoire pour INCOMPLETE.
-    InstructorAssignment:
-      type: object
-      required:
-      - instructorId
-      properties:
-        instructorId:
-          type: string
-          format: uuid
     Contract:
       type: object
       required:
@@ -8447,6 +9422,11 @@
           format: uuid
         totalPrice:
           $ref: '#/components/schemas/Money'
+        # AJOUT MAQUETTE : C-05 : les trois montants sont figés au contrat (décision 3)
+        trainingPrice:
+          allOf:
+          - $ref: '#/components/schemas/Money'
+          x-maquette-added: true
         examFee:
           $ref: '#/components/schemas/Money'
         theoryMinutes:
@@ -8884,6 +9864,25 @@
         reconciledAt:
           type: string
           format: date-time
+        # AJOUT MAQUETTE : C-18 : suivi des paiements – élève
+        student:
+          allOf:
+          - $ref: '#/components/schemas/PersonRef'
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-18 : suivi des paiements – offre souscrite
+        offerName:
+          type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-18 : suivi des paiements – rang de l’échéance payée
+        installmentRank:
+          type: integer
+          format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-28 : remboursement ouvert par le refus de l’inscription ; suite au lot 10 (N-09)
+        refund:
+          allOf:
+          - $ref: '#/components/schemas/Refund'
+          x-maquette-added: true
     PaymentNotification:
       type: object
       required:
@@ -9178,13 +10177,16 @@
       - CANCELLED
       - ABSENT
     AbsenceType:
+      # ÉCART ARBITRÉ : C-11 : plus d’absence « justifiée » par décision (décision 5, P-12)
+      x-maquette-changed:
+        enum: 'C-11 : plus d’absence justifiée par décision (décision 5, P-12)'
+        description: 'C-11 : trois cas au lieu de quatre (décision 5, P-12)'
       type: string
       enum:
       - REPORTED_IN_TIME
-      - JUSTIFIED
       - LATE_CANCELLATION
       - NO_SHOW
-      description: Les quatre cas de RM-008.
+      description: Signalée au moins 24 h avant, signalée plus tard, ou constatée par le moniteur.
     Slot:
       type: object
       required:
@@ -9226,6 +10228,9 @@
           type: string
           format: date-time
     LessonCreate:
+      # ÉCART ARBITRÉ : C-03 : point de prise en charge facultatif (décision 1)
+      x-maquette-changed:
+        required: 'C-03 : point de prise en charge facultatif (décision 1)'
       type: object
       required:
       - enrollmentId
@@ -9233,7 +10238,6 @@
       - vehicleId
       - startsAt
       - endsAt
-      - meetingPoint
       properties:
         enrollmentId:
           type: string
@@ -9253,6 +10257,9 @@
         meetingPoint:
           type: string
     Lesson:
+      # ÉCART ARBITRÉ : C-03 : point de prise en charge facultatif (décision 1)
+      x-maquette-changed:
+        required: 'C-03 : point de prise en charge facultatif (décision 1)'
       type: object
       required:
       - id
@@ -9264,7 +10271,6 @@
       - startsAt
       - endsAt
       - durationMinutes
-      - meetingPoint
       - status
       - version
       properties:
@@ -9309,6 +10315,48 @@
         version:
           type: integer
           format: int32
+        # AJOUT MAQUETTE : C-14 : origine de l’annulation, élève ou auto-école (décision 5)
+        cancellationOrigin:
+          type: string
+          enum:
+          - STUDENT
+          - SCHOOL
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-14 : motif de l’annulation par le gérant ; jamais transmis au moniteur (P-13)
+        cancellationReason:
+          type: string
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-31 : date du signalement, visible du moniteur (P-13)
+        absenceReportedAt:
+          type: string
+          format: date-time
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-31 : justificatif fourni ou non, visible du moniteur sans le document (P-13)
+        justificationProvided:
+          type: boolean
+          x-maquette-added: true
+    # AJOUT MAQUETTE : C-14 : origine d’une annulation (décision 5)
+    CancellationOrigin:
+      x-maquette-added: true
+      type: string
+      enum:
+      - STUDENT
+      - SCHOOL
+    # AJOUT MAQUETTE : C-14 : annulation par le gérant (décision 5)
+    LessonCancellation:
+      x-maquette-added: true
+      type: object
+      required:
+      - reason
+      - origin
+      properties:
+        reason:
+          type: string
+          minLength: 3
+          maxLength: 1000
+        origin:
+          $ref: '#/components/schemas/CancellationOrigin'
+      description: Imputable à l’élève, la séance suit la règle d’une absence signalée par l’élève ; imputable à l’auto-école, elle n’est pas déduite.
     VehicleRef:
       type: object
       required:
@@ -9353,6 +10401,9 @@
           format: date-time
       description: Heure réelle sur le terrain, utile après une saisie hors connexion.
     AbsenceReport:
+      # ÉCART ARBITRÉ : C-11 : états de décision retirés (décision 5, P-12)
+      x-maquette-changed:
+        properties/status: 'C-11 : états de décision retirés (décision 5, P-12)'
       type: object
       required:
       - id
@@ -9388,26 +10439,57 @@
           - RECORDED
           - AWAITING_JUSTIFICATION
           - JUSTIFICATION_SUBMITTED
-          - JUSTIFIED
-          - JUSTIFICATION_REJECTED
         restoredMinutes:
           type: integer
           format: int32
           minimum: 0
           description: Durée en minutes.
-    AbsenceDecision:
+        # AJOUT MAQUETTE : C-31 : séance concernée, pour la liste du gérant
+        lesson:
+          allOf:
+          - $ref: '#/components/schemas/Lesson'
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-31 : un justificatif a été déposé
+        justificationProvided:
+          type: boolean
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-30 : minutes retenues, avant toute restitution
+        deductedMinutes:
+          type: integer
+          format: int32
+          minimum: 0
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-30 : restitution, automatique ou décidée par le gérant
+        restitution:
+          allOf:
+          - $ref: '#/components/schemas/AbsenceRestitution'
+          x-maquette-added: true
+    # AJOUT MAQUETTE : C-30 : trace d’une restitution d’heures (P-11, P-12)
+    AbsenceRestitution:
+      x-maquette-added: true
       type: object
       required:
-      - decision
-      - reason
+      - origin
+      - minutes
+      - restoredAt
       properties:
-        decision:
+        origin:
           type: string
           enum:
-          - JUSTIFY
-          - REJECT
+          - AUTOMATIC
+          - MANAGER
+        minutes:
+          type: integer
+          format: int32
+          minimum: 0
+          description: Durée en minutes.
         reason:
           type: string
+        restoredBy:
+          $ref: '#/components/schemas/PersonRef'
+        restoredAt:
+          type: string
+          format: date-time
     WeeklySlot:
       type: object
       required:
@@ -9445,6 +10527,34 @@
           items:
             $ref: '#/components/schemas/WeeklySlot'
       description: Heures locales Africa/Douala.
+    # AJOUT MAQUETTE : C-15 : plages habituelles de l’élève, indicatives (décision 6)
+    StudentAvailability:
+      x-maquette-added: true
+      type: object
+      required:
+      - slots
+      properties:
+        slots:
+          type: array
+          items:
+            $ref: '#/components/schemas/WeeklySlot'
+      description: Heures locales Africa/Douala. Sans plage, l’élève est considéré comme disponible.
+    # AJOUT MAQUETTE : C-15 : avertissements avant de planifier (décisions 1 et 6, P-02)
+    PlanningWarnings:
+      x-maquette-added: true
+      type: object
+      required:
+      - warnings
+      properties:
+        warnings:
+          type: array
+          items:
+            type: string
+            enum:
+            - SUNDAY
+            - OUTSIDE_STUDENT_HOURS
+            - OUTSIDE_INSTRUCTOR_HOURS
+            - INSTRUCTOR_REQUEST_PENDING
     UnavailabilityCreate:
       type: object
       required:
@@ -9484,6 +10594,107 @@
           type: array
           items:
             $ref: '#/components/schemas/Lesson'
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    InstructorAbsenceStatus:
+      x-maquette-added: true
+      type: string
+      enum:
+      - PENDING
+      - ACCEPTED
+      - REFUSED
+      - CANCELLED
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    InstructorAbsence:
+      x-maquette-added: true
+      type: object
+      required:
+      - id
+      - instructor
+      - startsAt
+      - endsAt
+      - reason
+      - status
+      - declaredBy
+      - declaredAt
+      - justificationProvided
+      - impactedLessons
+      properties:
+        id:
+          type: string
+          format: uuid
+        instructor:
+          $ref: '#/components/schemas/PersonRef'
+        startsAt:
+          type: string
+          format: date-time
+        endsAt:
+          type: string
+          format: date-time
+        reason:
+          type: string
+        status:
+          $ref: '#/components/schemas/InstructorAbsenceStatus'
+        declaredBy:
+          $ref: '#/components/schemas/PersonRef'
+        declaredAt:
+          type: string
+          format: date-time
+        justificationProvided:
+          type: boolean
+        decidedBy:
+          $ref: '#/components/schemas/PersonRef'
+        decidedAt:
+          type: string
+          format: date-time
+        decisionReason:
+          type: string
+        cancelledBy:
+          $ref: '#/components/schemas/PersonRef'
+        cancelledAt:
+          type: string
+          format: date-time
+        impactedLessons:
+          type: array
+          items:
+            $ref: '#/components/schemas/Lesson'
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    InstructorAbsenceDecision:
+      x-maquette-added: true
+      type: object
+      required:
+      - decision
+      properties:
+        decision:
+          type: string
+          enum:
+          - ACCEPT
+          - REFUSE
+        reason:
+          type: string
+          maxLength: 1000
+    # AJOUT MAQUETTE : C-13 : absence du moniteur (décision 5, P-01, P-14)
+    InstructorAbsencePage:
+      x-maquette-added: true
+      type: object
+      required:
+      - items
+      - page
+      - size
+      - totalItems
+      properties:
+        items:
+          type: array
+          items:
+            $ref: '#/components/schemas/InstructorAbsence'
+        page:
+          type: integer
+          format: int32
+        size:
+          type: integer
+          format: int32
+        totalItems:
+          type: integer
+          format: int64
     VehicleInput:
       type: object
       required:
@@ -9700,6 +10911,75 @@
         totalItems:
           type: integer
           format: int64
+    # AJOUT MAQUETTE : C-21 : indisponibilités d’un véhicule
+    UnavailabilityPage:
+      x-maquette-added: true
+      type: object
+      required:
+      - items
+      - page
+      - size
+      - totalItems
+      properties:
+        items:
+          type: array
+          items:
+            $ref: '#/components/schemas/Unavailability'
+        page:
+          type: integer
+          format: int32
+        size:
+          type: integer
+          format: int32
+        totalItems:
+          type: integer
+          format: int64
+    # AJOUT MAQUETTE : C-10 : élève d’un moniteur
+    InstructorStudent:
+      x-maquette-added: true
+      type: object
+      required:
+      - enrollmentId
+      - student
+      - licenceCategory
+      properties:
+        enrollmentId:
+          type: string
+          format: uuid
+        student:
+          $ref: '#/components/schemas/PersonRef'
+        licenceCategory:
+          $ref: '#/components/schemas/LicenceCode'
+        lastLessonAt:
+          type: string
+          format: date-time
+        nextLessonAt:
+          type: string
+          format: date-time
+      description: lastLessonAt et nextLessonAt ne comptent que les séances du moniteur connecté ; elles sont absentes s’il n’y en a pas.
+    # AJOUT MAQUETTE : C-10 : élèves d’un moniteur
+    InstructorStudentPage:
+      x-maquette-added: true
+      type: object
+      required:
+      - items
+      - page
+      - size
+      - totalItems
+      properties:
+        items:
+          type: array
+          items:
+            $ref: '#/components/schemas/InstructorStudent'
+        page:
+          type: integer
+          format: int32
+        size:
+          type: integer
+          format: int32
+        totalItems:
+          type: integer
+          format: int64
     VehiclePage:
       type: object
       required:
@@ -10197,7 +11477,10 @@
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
@@ -10207,10 +11490,16 @@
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
@@ -10223,7 +11512,10 @@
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
@@ -10233,7 +11525,10 @@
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
@@ -10264,7 +11559,10 @@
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
@@ -10274,7 +11572,10 @@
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
@@ -10285,7 +11586,10 @@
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
@@ -10650,6 +11954,62 @@
           - HIDE
         reason:
           type: string
+    # AJOUT MAQUETTE : C-18 : solde d’une inscription, lisible par le site
+    SiteBalance:
+      x-maquette-added: true
+      type: object
+      required:
+      - enrollmentId
+      - student
+      - licenceCategory
+      - netDue
+      - paid
+      - balance
+      - overdueAmount
+      properties:
+        enrollmentId:
+          type: string
+          format: uuid
+        student:
+          $ref: '#/components/schemas/PersonRef'
+        offerName:
+          type: string
+        licenceCategory:
+          $ref: '#/components/schemas/LicenceCode'
+        netDue:
+          $ref: '#/components/schemas/Money'
+        paid:
+          $ref: '#/components/schemas/Money'
+        balance:
+          $ref: '#/components/schemas/Money'
+        overdueAmount:
+          $ref: '#/components/schemas/Money'
+        nextDueDate:
+          type: string
+          format: date
+    # AJOUT MAQUETTE : C-18 : page de soldes
+    SiteBalancePage:
+      x-maquette-added: true
+      type: object
+      required:
+      - items
+      - page
+      - size
+      - totalItems
+      properties:
+        items:
+          type: array
+          items:
+            $ref: '#/components/schemas/SiteBalance'
+        page:
+          type: integer
+          format: int32
+        size:
+          type: integer
+          format: int32
+        totalItems:
+          type: integer
+          format: int64
     SiteDashboard:
       type: object
       required:
@@ -10691,6 +12051,16 @@
           $ref: '#/components/schemas/Money'
         overdueAmount:
           $ref: '#/components/schemas/Money'
+        # AJOUT MAQUETTE : C-18 : « Élèves non soldés » (décision 8) – élèves distincts dont le solde n’est pas nul
+        unsettledStudents:
+          type: integer
+          format: int32
+          x-maquette-added: true
+        # AJOUT MAQUETTE : C-18 : total restant à payer par les élèves du site
+        outstandingAmount:
+          allOf:
+          - $ref: '#/components/schemas/Money'
+          x-maquette-added: true
     OrganizationDashboard:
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
