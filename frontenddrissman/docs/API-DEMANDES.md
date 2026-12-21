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

## Libellés écrits faute de libellé au contrat

Accueil : « Toutes les notes », « 3 et plus », « 4.5 et plus » (options de la note minimale, seule « 4 et plus » est lisible) ; « Nous contacter » et « Se connecter » (menu « Pour les auto-écoles », jamais ouvert sur les maquettes).

## Différence entre les deux contrats

Commande (depuis la racine du projet) :

```sh
diff -u docs/api/drissman-openapi.yaml docs/api/drissman-openapi.maquette.yaml
```

Résultat au 21/12/2026 (vérifié aussi par `tests/maquette-contract.test.ts`, qui refuse toute suppression ou modification) :

```diff
--- docs/api/drissman-openapi.yaml	2026-12-19 18:52:12.000000000 +0100
+++ docs/api/drissman-openapi.maquette.yaml	2026-12-21 07:43:30.311580558 +0100
@@ -262,6 +262,84 @@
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
   /api/v1/public/licence-categories:
     get:
       tags:
@@ -332,6 +410,28 @@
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
       - $ref: '#/components/parameters/Page'
       - $ref: '#/components/parameters/Size'
       - $ref: '#/components/parameters/Sort'
@@ -7203,6 +7303,29 @@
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
```

## Règles pour un ajout

- Commentaire `# AJOUT MAQUETTE : <écran> – <raison>` et propriété `x-maquette-added: true` (pour une valeur d'énumération ajoutée, la propriété se pose sur le schéma qui la porte).
- Une opération ajoutée porte aussi `x-phase`, sinon elle n'est pas simulée dans les tests.
- Puis `npm run generate:api`, simulation dans le faux Kernel, et une ligne dans le tableau ci-dessus.
