# Parcours d'inscription et de paiement

Du devis au premier versement (phase MVP). Sources : contrat `drissman-openapi.yaml` (domaines Inscription et Finance), CLAUDE.md §4. Décisions : `docs/DECISIONS.md`, section « Tunnel d'inscription et paiement ».

## Vue d'ensemble

```mermaid
flowchart TD
  A[Fiche d'offre /offres/:id] -->|Souscrire| B{Connecté ?}
  B -->|non| L[Connexion Kernel] --> C
  B -->|oui| C[/souscrire/:offerId/]
  C -->|POST /quotes + Idempotency-Key| D{Réponse}
  D -->|409 OFFER_NOT_AVAILABLE| E1[Message + autres offres du site]
  D -->|201 devis| F[Récapitulatif du devis ?devis=id]
  F -->|devis expiré| C
  F -->|POST /enrollments + Idempotency-Key| G{Réponse}
  G -->|409 QUOTE_EXPIRED| H[Message + nouveau devis] --> C
  G -->|201 inscription DRAFT| I[/eleve/inscriptions/:id/]
  I --> J[Pièces exigées : dépôt, remplacement\nPOST /enrollments/:id/documents]
  J -->|toutes déposées| K[Acceptation des conditions de l'offre]
  K -->|POST /submission + Idempotency-Key\ntermsVersion = offerVersionId| M{Réponse}
  M -->|409 INVALID_STATUS_TRANSITION| N[Actualiser]
  M -->|200 SUBMITTED| O[Échéancier GET /account]
  O -->|une échéance, un mode| P[Paiement : voir machine d'états]
  P -->|SUCCEEDED lu par GET /payments/:id| Q[Échéance PAYÉE d'après le compte serveur\nReçu GET /payments/:id/receipt]
  P -->|FAILED| R[Message + nouvelle tentative, nouvelle clé] --> O
```

## Machine d'états du paiement

Implémentation : `src/features/pay-installment/model/paymentMachine.ts` (fonction pure, testée), pilotée par `usePayment`.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> submitting: submit (un 2e clic est ignoré)
  idle --> pending: resume (paiement PENDING trouvé au chargement)
  idle --> succeeded: resume (SUCCEEDED lu par GET)
  idle --> failed: resume (FAILED lu par GET)
  submitting --> pending: POST 201 (même annoncé SUCCEEDED : rien n'est accordé)
  submitting --> error: POST refusé ou échec réseau
  error --> submitting: submit (même clé si échec transitoire, sinon nouvelle clé)
  pending --> pending: GET toujours PENDING ou erreur réseau
  pending --> succeeded: GET SUCCEEDED
  pending --> failed: GET FAILED
  pending --> refunded: GET REFUNDED
  pending --> unconfirmed: 5 min sans réponse définitive
  unconfirmed --> pending: « Vérifier à nouveau »
  failed --> idle: « Réessayer » (nouvelle clé)
  refunded --> idle: « Réessayer » (nouvelle clé)
  succeeded --> [*]: router.refresh() relit l'échéancier
```

## Reprise après fermeture de l'onglet, rechargement ou retour arrière

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant F as Frontend (BFF)
  participant B as Backend
  N->>F: POST /enrollments/:id/payments (Idempotency-Key K)
  F->>B: relais avec jeton du cookie
  B-->>N: 201 PENDING (+ redirectUrl pour la carte)
  Note over N: onglet fermé, rechargement ou retour du fournisseur
  N->>F: GET /eleve/inscriptions/:id
  F->>B: GET /enrollments/:id/payments (tri -createdAt)
  B-->>F: dernier paiement de l'échéance : PENDING
  F-->>N: page avec le paiement en cours (suivi repris, aucun droit affiché)
  loop 2 s puis jusqu'à 10 s
    N->>F: GET /payments/:id
    F->>B: relais
    B-->>N: PENDING, puis SUCCEEDED ou FAILED
  end
  Note over N: si le renvoi du POST est nécessaire, la clé K est relue dans sessionStorage
```

## Erreurs et actions proposées

| Code ou type | Message (dictionnaire) | Action |
|---|---|---|
| `OFFER_NOT_AVAILABLE` | Cette offre n'est plus disponible. | Voir les autres offres de l'auto-école |
| `QUOTE_EXPIRED` | Ce devis a expiré. Demandez un nouveau devis. | Demander un nouveau devis |
| `INSTALLMENT_ALREADY_PAID` | Cette échéance est déjà payée. | Actualiser |
| `INVALID_STATUS_TRANSITION` | message du dictionnaire | Actualiser |
| `ACTIVE_ENROLLMENT_EXISTS`, `REGISTRATION_ALREADY_EXISTS` | message du dictionnaire | Voir mes inscriptions |
| `DOCUMENTS_NOT_ALL_VALID`, `CONSENT_MISSING` | message du dictionnaire | Vérifier mon dossier (ancre des pièces) |
| `PAYMENT_NOT_SUCCEEDED` (reçu) | Le paiement n'est pas encore confirmé. | aucune |
| 401 | message générique de session | Me reconnecter |
| réseau, 502/504, 412 | message générique | Réessayer |
| autre code | message générique, jamais le texte technique | aucune |

La table est dans `src/shared/api/errors/actions.ts` (testée).

## Absence à une séance (espace élève)

```mermaid
flowchart TD
  A[/eleve/planning/:lessonId/] -->|séance PLANNED| B[Motif de l'absence]
  B -->|POST /lessons/:id/absence-reports + Idempotency-Key| C{Réponse}
  C -->|409 INVALID_STATUS_TRANSITION| D[Message + actualiser]
  C -->|201 signalement à temps| E[Séance annulée, retenue de l'offre]
  C -->|201 signalement tardif| F[Séance ABSENT, retenue de l'offre]
  E --> G[Signalement relu sur le serveur, justificatif possible pendant 48 h]
  F --> G
  G -->|POST /absence-reports/:id/documents| H[Justificatif envoyé : heures rendues si l'élève a prévenu 24 h avant]
```
