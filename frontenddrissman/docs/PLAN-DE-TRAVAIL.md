# Drissman frontend : analyse actualisée et plan de travail

| | |
|---|---|
| **Version** | 1.2, 2 janvier 2027. Intègre vos réponses du 31 décembre et du 2 janvier (§ 2) |
| **Statut** | Lots 2, 3 et 4 autorisés et réalisés le 31 décembre 2026, sauf le transfert et la désactivation d'un véhicule (P-15) et ce qui dépend de P-10. Lot 5 autorisé et réalisé le 2 janvier 2027. Les autres lots attendent votre validation |
| **Référence fonctionnelle** | `docs/ARBITRAGES-FONCTIONNELS.pdf`, version 1.1. L'ancien fichier Markdown du même nom a été supprimé |
| **Autres sources** | Cahier des charges (CDC), Besoins fonctionnels, revue du frontend, contrat d'API 1.0.0-rc.1, code au commit `86525ed` |

**Codes utilisés**
- **D-xx** : divergence avec le CDC. **P-xx** : point à confirmer. **C-xx** : évolution du contrat d'API. Ces trois listes viennent du PDF.
- **N-xx** : point d'attention relevé pendant cette actualisation (§ 7).
- D-14 à D-17 et C-27 à C-31 sont ajoutés ici à la suite de vos réponses ; ils ne figurent pas encore dans le PDF.

## Sommaire

1. [État du projet](#1-état-du-projet)
2. [Arbitrages applicables](#2-arbitrages-applicables)
3. [Divergences avec le CDC](#3-divergences-avec-le-cahier-des-charges)
4. [Points encore ouverts](#4-points-encore-ouverts)
5. [Dépendances techniques et backend](#5-dépendances-techniques-et-backend)
6. [Plan de développement](#6-plan-de-développement)
7. [Risques et points d'attention](#7-risques-et-points-dattention)
8. [Annexe : chaque exigence ouverte et son lot](#8-annexe--chaque-exigence-ouverte-et-son-lot)

---

## 1. État du projet

### 1.1 Ce qui a changé depuis l'analyse précédente

- **Code** : rien. Les constats précédents restent valables.
- **Arbitrages** : une seule règle de fond change dans la version 1.1. La commission est due **et réglée** à la souscription, avec le premier versement de l'élève, sans report à une échéance ultérieure. Le point P-18 est donc arbitré.
- **Hors connexion** : aucun changement.
- **Plan** : mon plan précédent, trop resserré, ne citait plus certaines exigences déjà recensées (fiche du site, refus d'une inscription, délégations, journal d'audit, litiges…). Elles sont réintégrées, et un lot 14 est ajouté.

### 1.2 Contrôles effectués le 30 décembre 2026

| Contrôle | Résultat |
|---|---|
| Types TypeScript | Réussi |
| Règles de code | 0 erreur, 3 avertissements |
| Client d'API généré | Conforme au contrat de travail |
| Tests unitaires | 427 réussis sur 427 |
| Tests de parcours dans le navigateur | Non relancés. Dernier résultat, à la fin du lot 1 : 104 réussis, 1 ignoré |

### 1.3 Quatre états à distinguer

| État | Définition | Situation actuelle |
|---|---|---|
| **Interface préparée** | L'écran existe, sans parcours complet | Suivi des avenants dans le contrat, étape « Prêt pour l'examen » |
| **Simulée** | Le parcours fonctionne avec le faux backend | Tout ce qui fonctionne aujourd'hui |
| **Opérationnelle** | Le parcours fonctionne avec le vrai backend | **Aucune fonction** |
| **En attente d'intégration** | Développée et simulée ; dépend d'une réponse ou d'une livraison backend | Connexion, paiement, notifications, tous les espaces |

Le contrat de travail compte 170 opérations, dont 2 réservées à des systèmes externes. Le frontend en utilise 104 :

| Phase du contrat | Opérations | Utilisées par le frontend |
|---|---:|---:|
| MVP | 92 | 87 |
| Après MVP | 39 | 13 |
| Semestre 2 | 39 | 4 |

### 1.4 Le parcours du MVP, étape par étape

Le CDC définit le MVP par ce parcours (§ 6.1).

| Étape | État | Reste à faire | Lot |
|---|---|---|---|
| Vitrine, recherche, comparaison | Simulée | Corrections mineures, fin de la notion « frais inclus » | 2, 4 |
| Connexion et création de compte | Simulée par un choix de profil | Deux vrais parcours | 6 |
| Devis et souscription | Simulée | Total = formation + frais d'examen | 4 |
| Dépôt et vérification du dossier | Simulée | Refus motivé, pièces expirées, ancienneté | 4 |
| Paiement et validation de l'inscription | Simulée | Suivi des paiements et soldes | 4 |
| Calendrier et planification | Simulée | Absences, disponibilités, avertissements | 5 |
| Organisation : personnel, sites, véhicules | Simulée | Responsabilités à inverser entre gérant et super-gérant | 3 |

### 1.5 Bilan de couverture

Sur 146 exigences suivies : 32 sont couvertes, 1 ne relève pas du frontend et 113 restent partielles ou absentes. Les arbitrages en écartent 2 : les **dépenses de fonctionnement** (décision 8) et l'**accord de principe** (décision 10). Il en reste **111**, toutes affectées à un lot dans l'annexe.

Certaines exigences « couvertes » le sont selon l'ancienne règle et devront changer : ajout de véhicule par le gérant, barème 5 / 8 / 7, motif d'approbation obligatoire.

---

## 2. Arbitrages applicables

Les 13 décisions figurent bien dans le PDF, sans contradiction entre elles. **Aucune n'est encore entièrement appliquée dans le code**, puisque l'implémentation n'est pas autorisée.

| N° | Règle applicable | Écart actuel dans le frontend | Lot |
|---|---|---|---|
| 1 | Le super-gérant seul affecte et retire le personnel ; un moniteur par site ; le moniteur saisit ses disponibilités | Le gérant affecte encore et saisit les disponibilités | 3, 5 |
| 2 | Connexion pour tous ; inscription publique des élèves seulement ; comptes du personnel créés par le super-gérant ; comptes de démonstration à part | Un seul bouton mène à un choix de profil | 6 |
| 3 | Total = formation + frais d'examen, calculé par le serveur, figé au contrat ; examen après règlement intégral | Total saisi à la main ; frais « inclus » ou « en plus » | 4, 11 |
| 4 | Aucun moniteur permanent ; séance de synthèse ; dernière évaluation valide comme référence | Bloc « Moniteur » sur l'inscription | 3, 9 |
| 5 | L'élève informe ; le gérant accepte ou refuse l'absence d'un moniteur ; origine conservée ; secrétaire hors circuit | La secrétaire décide ; le gérant ne voit qu'un nombre | 5 |
| 6 | Disponibilités de l'élève indicatives, avec avertissement | Fonction absente | 5 |
| 7 | Deux indicateurs ; pratique 6 / 8 / 6 ; 12/20 ; « Connaissance du véhicule » | Barème 5 / 8 / 7, libellé « Véhicule », pas de théorie | 2, 8, 9 |
| 8 | « Suivi des paiements », sans dépenses ; « Élèves non soldés » | Module « Finances », « Impayés », « Encaissements du mois » | 2, 4 |
| 9 | Parc administré par le super-gérant ; disponibilité par le gérant | L'inverse pour l'ajout et la modification | 3 |
| 10 | En attente, actif ou refusé ; motif facultatif à l'approbation ; historique | Motif toujours exigé, pas d'historique | 6 |
| 11 | Une commission par souscription, sur le prix total, réglée avec le premier versement ; taux général ou particulier figé ; suivi des règlements | Commission par paiement, taxe supposée de 19,25 % | 7 |
| 12 | Hors connexion limité à ce que prévoient les documents, tarifs compris | Fonction absente | 13 |
| 13 | MVP d'abord, puis tout le périmètre ; contrat de travail avant contrat officiel | Écrans activés par phase entière | 2, puis tous |

### Conséquences de la règle de commission actualisée

- **Déclenchement** : le premier versement confirmé règle la commission. Les versements suivants n'en créent pas.
- **Données par souscription** : prix total, taux appliqué, commission générée, montant réglé, solde, historique des règlements.
- **Base** : le montant total de l'offre souscrite, donc la formation et les frais d'examen (décision 3).
- **Backend** : le mécanisme technique entre l'auto-école et Drissman reste à concevoir, en respectant cette échéance.
- **Garantie** : le premier versement ne peut pas être inférieur à la commission. Elle est donc toujours réglée en une fois.

### Réponses du 31 décembre 2026

| Point | Votre réponse | Conséquence | Lot |
|---|---|---|---|
| P-08 | Pas de minimum par axe : seule la note cumulée de la pratique compte | Pratique validée si le total atteint 12/20. Les trois axes restent notés et affichés, sans seuil propre | 2 |
| P-09 | Les notes se saisissent pendant la séance | Saisie ouverte quand la séance est « En cours ». Aujourd'hui, le formulaire s'affiche mais l'enregistrement est refusé | 2 |
| N-01 | Le premier versement ne peut pas être inférieur à la commission | Contrôle par le serveur ; un échéancier trop bas est refusé avec un message clair | 7 |
| N-02 | Une inscription refusée conduit au remboursement | Le refus d'une inscription déjà payée ouvre un remboursement, visible par l'élève et le gérant | 4, puis 10 |

### Réponses du 2 janvier 2027

| Point | Votre réponse | Lot |
|---|---|---|
| P-01 | Le moniteur gère ses plages. Le gérant les lit et peut seulement déclarer une absence exceptionnelle, conservée dans l'historique | 5 |
| P-02 | Séance possible le dimanche, après un avertissement affiché avant la programmation ; jamais proposé automatiquement, jamais bloqué | 5 |
| P-11 | Heures rendues automatiquement si l'élève prévient au moins 24 h avant et fournit un justificatif. Sans justificatif, la retenue de l'offre s'applique | 5 |
| P-12 | Moins de 24 h avant : aucune restitution automatique. Le gérant peut rendre les heures, avec un motif conservé, pour toute absence qui en a coûté | 5 |
| P-13 | Le moniteur voit l'absence, sa date et « justificatif fourni », ni la pièce ni l'explication. Le gérant voit tout | 5 |
| P-14 | Le moniteur demande une absence sur une période ; le gérant voit les séances touchées, puis accepte ou refuse | 5 |
| Délai | Justificatif accepté dans les 48 h qui suivent le signalement | 5 |

---

## 3. Divergences avec le cahier des charges

Le PDF en recense 13, dont le contenu ne change pas. Vos réponses du 31 décembre et du 2 janvier en ajoutent quatre, D-14 à D-17, à reporter dans le PDF. D-11 est précisée par la nouvelle règle de règlement. **Traitement commun** : la décision s'applique, le CDC officiel n'est pas modifié, et chaque écart devra figurer dans l'avenant ou la révision prévue par la décision 13.

| Réf. | Règle appliquée | Traitement dans le frontend et le faux backend | Contrat | Lot |
|---|---|---|---|---|
| D-01 | Un seul site par moniteur | Seconde affectation active refusée | C-01 | 3 |
| D-02 | Le moniteur saisit ses disponibilités | Écran déplacé vers le moniteur | C-02 | 5 |
| D-03 | Frais d'examen toujours ajoutés | Total calculé, indicateur « inclus » supprimé | C-05 | 4 |
| D-04 | Examen après règlement intégral | Présentation bloquée si le solde n'est pas nul | C-06 | 11 |
| D-05 | Aucun moniteur permanent | Lien remplacé par les séances | C-07, C-10 | 3 |
| D-06 | Barème 6 / 8 / 6 | Notes, graphiques et données de démonstration | C-16 | 2 |
| D-07 | Justificatif = information | Décision sur le justificatif retirée | C-11 | 5 |
| D-08 | Secrétaire hors des absences | Page et accès retirés | C-12 | 5 |
| D-09 | Parc géré par le super-gérant | Gestion déplacée ; 403 pour le gérant | C-19, C-20 | 3 |
| D-10 | Motif facultatif à l'approbation | Formulaire de décision adapté | C-22 | 6 |
| D-11 | Commission unique, réglée au premier versement | Nouveau calcul et suivi | C-24, C-26 | 7 |
| D-12 | Base : prix total, sans taxe | Hypothèse de 19,25 % supprimée | C-24 | 7 |
| D-13 | Tarifs consultables hors connexion | Ajoutés aux données téléchargées | À étudier | 13 |
| D-14 | Notes saisies pendant la séance. Le CDC les prévoit « à l'issue d'une séance réalisée » (EF-MON-007) | Saisie acceptée pour une séance en cours | C-27 | 2 |
| D-15 | Aucun minimum par axe. Le CDC exige des planchers de 2,5, 4 et 3,5 (EF-MON-008, EF-MON-009, RM-MON-002) | Planchers retirés du calcul et des données | C-16 | 2, 9 |
| D-16 | Prévenir 24 h avant ne suffit plus : il faut aussi un justificatif. Le CDC rend les heures dès que l'élève prévient à temps (RM-008, RM-ELV-003) | Retenue au signalement, restitution au dépôt | C-30 | 5 |
| D-17 | Un justificatif tardif ne rend aucune heure ; seul un geste motivé du gérant le fait. Le CDC prévoit la restitution d'une absence justifiée (RM-008) | Action distincte du gérant, tracée | C-11, C-30 | 5 |

---

## 4. Points encore ouverts

Il reste **12 points** du PDF : P-18 y est arbitré, et vous avez répondu à P-08 et P-09 le 31 décembre, puis à P-01, P-02 et P-11 à P-14 le 2 janvier. Je n'y propose pas de réponse. Une règle s'applique en attendant : **la partie concernée n'est pas développée et le comportement existant n'est pas modifié**.

### 4.1 Points qui bloquent une partie du MVP

| Réf. | Question résumée | Ce qui attend la réponse | Lot | Qui répond |
|---|---|---|---|---|
| P-15 | Séances prévues sur un véhicule transféré ou désactivé ? Indisponibilité par le super-gérant ? | Transfert et désactivation | 3 | Vous |
| P-10 | Le gérant garde-t-il brut, net et frais supplémentaires ? | Indicateurs brut et net ; ajout de frais | 4, 10 | Vous |
| P-03 | Le véhicule reste-t-il à choisir ? | Rien : le choix du véhicule reste en place | 5 | Vous |
| P-04 | Protocole d'authentification du Kernel ? | Connexion réelle | 6 | Backend et Kernel |
| P-05 | Provisionnement des comptes du personnel ? | Création réelle des comptes | 6 | Backend et Kernel |
| P-06 | Comment une auto-école dépose-t-elle sa demande ? | Accès au formulaire de demande | 6 | Vous, puis backend |
| P-07 | Qui attribue le matricule ? | Champ matricule | 6 | Vous |

### 4.2 Points qui concernent la suite

| Réf. | Question résumée | Lot | Qui répond |
|---|---|---|---|
| P-16 | Commission après résiliation, remboursement (y compris après un refus d'inscription) ou avenant ? | 7, 10 | Vous |
| P-17 | Commission si aucun premier versement n'est effectué ? | 7 | Vous |
| P-19 | Taux réel et acceptation du partenariat ? | 7 | Vous |
| P-20 | Cours téléchargés, absence en file d'attente, brouillon de clôture ? | 13 | Vous |
| P-21 | Sens de « brouillon signé localement » ? | 13 | Vous |

### 4.3 Ordre utile des réponses

1. **Avant la fin du lot 2** : N-08.
2. **Avant la fin du lot 3** : P-15.
3. **Avant la fin du lot 4** : P-10, N-09.
4. **Avant le lot 5** : *répondu le 2 janvier 2027*.
5. **Avant le lot 6** : P-06, P-07. P-04 et P-05 sont à demander **dès maintenant**, car ils dépendent d'autres équipes.

---

## 5. Dépendances techniques et backend

### 5.1 Évolutions du contrat, par lot

Les 26 évolutions du PDF sont conservées. Chacune attend une réponse du backend : accepté, refusé ou à adapter.

| Lot | Évolutions | Contenu |
|---|---|---|
| 3 | C-01, C-07, C-10, C-19, C-20, C-21 | Affectations, fin du moniteur permanent, élèves du moniteur, véhicules |
| 4 | C-05, C-18 | Total calculé, solde et nom de l'élève |
| 5 | C-02, C-03, C-11, C-12, C-13, C-14, C-15 | Disponibilités, point de prise en charge, absences |
| 6 | C-04, C-22, C-23 | Comptes du personnel, motif facultatif, historique |
| 7 | C-24, C-25, C-26 | Commission, taux, règlements |
| 8 | C-17 | Validation de la théorie |
| 9 | C-08, C-09, C-16 | Type de séance, auteur de l'évaluation, barème |
| 11 | C-06 | Solde nul pour l'examen |

**Cinq évolutions s'ajoutent** à la suite de vos réponses :

| Réf. | Opération | Demande | Lot |
|---|---|---|---|
| C-27 | `createEvaluation` | Accepter une séance en cours ; aujourd'hui, erreur `LESSON_NOT_COMPLETED` | 2 |
| C-28 | `refuseEnrollment`, `requestRefund`, `decideRefund` | Ouvrir un remboursement quand l'inscription refusée a été payée | 4, 10 |
| C-29 | Échéancier et premier paiement | Refuser un premier versement inférieur à la commission | 7 |
| C-30 | `reportAbsence`, `restoreAbsenceMinutes` | Retenue au signalement, restitution au dépôt du justificatif ou par un geste motivé du gérant | 5 |
| C-31 | `getLessonAbsence`, `Lesson` | Relecture du signalement par l'élève ; « justificatif fourni » visible du moniteur | 5 |

C-16 est précisée : `thresholdsMet` ne dépend plus que du total de 12/20.

**Deux compléments déjà connus**, absents de cette liste, restent à transmettre :
- le nom des personnes et des sites dans les affectations, où seuls des identifiants sont fournis ;
- l'accès du demandeur d'une auto-école à sa demande et à ses pièces avant l'approbation.

### 5.2 Autres dépendances

| Dépendance | Attendu de | Nécessaire pour |
|---|---|---|
| Adresse du backend et environnement de test | Backend | Toute fonction « opérationnelle » |
| Protocole de connexion, jetons, déconnexion, comptes | Backend et Kernel | Lot 6 en conditions réelles |
| Prestataire de paiement et retour serveur | Backend | Paiement réel, règlement de la commission |
| Remboursement réel : le contrat signale qu'aucun remboursement n'a été trouvé côté Kernel | Backend et Kernel | Refus d'une inscription payée (lots 4 et 10) |
| Mécanisme de règlement auto-école → Drissman | Backend | Lot 7 en conditions réelles |
| Format du fichier de résultats | Ministère, via le backend | Lot 11 |
| Cartographie, itinéraires et GPS | Fournisseurs, via le backend | Lot 12 |
| Protection contre les doublons et gestion des conflits | Backend | Lot 13 |

### 5.3 Dépendances techniques du frontend

- **Contrat de travail** : un test automatique refuse aujourd'hui toute modification ou suppression par rapport au contrat officiel. Il doit d'abord accepter des écarts marqués et justifiés (lot 2). Sans cela, aucun lot suivant ne peut avancer.
- **Droits du faux backend** : ils viennent directement du contrat de travail. Corriger un droit dans ce contrat le corrige aussi dans la simulation.
- **Client d'API généré** : retirer une opération fait échouer la vérification des types partout où elle sert encore. C'est un garde-fou utile.
- **Écrans activés par phase entière** : à remplacer par une activation écran par écran (lot 2), pour ne pas afficher de menus sans page.

---

## 6. Plan de développement

### 6.1 Priorités

| Priorité | Lots | But |
|---|---|---|
| **1. MVP** | 2, 3, 4, 5, 6, puis **jalon MVP** | Parcours complet et stable, de la vitrine à la séance planifiée |
| **2. Reste du périmètre** | 7, 8, 9, 10, 11, 12, 13, 14 | Fonctions simulées, prêtes à être reliées au backend |
| **3. Intégration** | Chantier transversal | Passer de « simulée » à « opérationnelle », fonction par fonction |

Aucun lot de priorité 2 ne commence avant la validation du jalon MVP, sauf décision contraire de votre part.

### 6.2 Correspondance des numéros

Le programme précédent a été renuméroté. Quelle que soit la numérotation utilisée, aucun lot ne disparaît.

| Sujet | Programme d'origine | Numéro actuel |
|---|---|---|
| Permissions, corrections rapides | 2 | 2 et 3 |
| Connexion et comptes | 3 | 6 |
| Gérant et secrétaire | 4 | 3, 4 et 5 |
| Cours théoriques | 5 | 8 |
| Quiz et progression théorique | 6 | 8 |
| Suivi pratique et avis | 7 | 9 |
| Super-gérant | 8 | 3 et 14 |
| Administrateur | 9 | 6, 7 et 14 |
| Avenants, résiliation, remboursements, factures | 10 | 10 |
| Examens, résultats, avis | 11 | 11 |
| Géolocalisation | 12 | 12 |
| Fonctions absentes du contrat | 13 | Réparties dans 3, 5, 6, 7, 9, 12 et 14 |
| Hors connexion | 14 | 13 |

### 6.3 Méthode commune à chaque lot

1. **Valider** ensemble le contenu exact et les réponses aux points P-xx concernés.
2. **Adapter** le contrat de travail, avec une justification pour chaque écart.
3. **Corriger** le faux backend, y compris les refus (403).
4. **Développer** les écrans, en réutilisant les composants existants.
5. **Tester** : règles, permissions, parcours dans le navigateur, téléphone et accessibilité, absence de régression.
6. **Rendre compte** : fichiers, résultats des tests, état de chaque fonction, dépendances restantes. Attendre l'accord pour le lot suivant.

Un test existant n'est modifié que si la règle a changé, et le bilan le signale.

---

### Priorité 1 : MVP du semestre 1

#### Lot 2. Socle et corrections simples

*Dépend de : rien. Attend une réponse pour un détail : N-08. Décisions 7, 8, 13.*

- **Vérifier** : la liste des 26 évolutions face au code ; les libellés à remplacer ; le défaut du filtre perdu sur `/auto-ecoles`.
- **Corriger**
  - « Véhicule » devient « Connaissance du véhicule » dans les notes, graphiques et tests.
  - « Finances » devient « Suivi des paiements » ; « Encaissements du mois » est retiré.
  - « Séances du jour » devient « Planning du site » ; « à activer » devient « à valider ».
  - Message « Séance replanifiée » qui disparaît aussitôt ; bouton Retour des offres ; écarts mis en évidence dans le comparateur.
  - Profil : consulter, puis modifier, enregistrer ou annuler ; accès aux pièces ; champ de photo affiché seulement en modification.
  - Indicateurs cliquables du super-gérant et de l'administrateur ; retrait du compte de test « Gérant et moniteur ».
- **Développer**
  - Contrôle du contrat acceptant des écarts marqués et justifiés.
  - Activation des écrans un par un.
  - Registre de l'état de chaque fonction (les quatre états du § 1.3).
  - Mise à jour des notes techniques remplacées par les arbitrages.
- **Corriger aussi, grâce à vos réponses**
  - Barème 6 / 8 / 6 dans les notes, graphiques, données de démonstration et tests ; notes fictives recalculées.
  - « Seuils atteints » calculé sur le seul total de 12/20, sans minimum par axe.
  - Notes enregistrables pendant une séance en cours.
- **Tester** : un total de 12/20 valide la pratique même avec un axe faible ; une note au-dessus du barème est refusée ; les notes s'enregistrent pendant la séance et sont refusées avant son début ; un écart non justifié au contrat est refusé ; aucun menu ne mène à une page absente ; aucun ancien libellé ne subsiste.
- **Livrables** : règle d'évolution du contrat, registre des états, écrans corrigés, liste à envoyer au backend.

#### Lot 3. Sites, personnel, véhicules et moniteurs

**Réalisé le 31 décembre 2026**, sauf le transfert et la désactivation d'un véhicule. L'annexe et les analyses décrivent l'état d'avant le lot ; l'état actuel est dans `docs/ETAT-DES-FONCTIONS.md`.

*Dépend de : lot 2. Attend une réponse pour une partie : P-15. Décisions 1, 4, 9.*

- **Vérifier** : tous les usages du moniteur permanent, y compris les droits et les données de démonstration ; les tests fondés sur les anciens droits du gérant.
- **Corriger**
  - Retirer au gérant l'affectation du personnel, ainsi que l'ajout et la modification d'un véhicule.
  - Retirer le bloc « Moniteur » de l'inscription et la notification « Nouvel élève ».
  - Fonder la liste des élèves d'un moniteur sur toutes ses séances, et non sur 31 jours.
- **Développer**
  - *Super-gérant* : personnel de toute l'organisation, flotte de tous les sites, ajout et affectation d'un véhicule, fiche détaillée d'un site.
  - *Super-gérant, après P-15* : transfert et désactivation d'un véhicule.
  - *Gérant* : fiche du site modifiable (horaires, adresse, contacts), indisponibilités d'un véhicule listées et annulables, occupation des véhicules.
  - *Moniteur* : ses catégories de permis et son site.
- **Tester** : le gérant reçoit un refus sur chaque opération retirée ; un moniteur ne peut pas être affecté à deux sites ; il ne voit pas l'élève d'un autre ; l'historique d'un véhicule est conservé.
- **Livrables** : responsabilités conformes aux décisions, liste des permissions testées.

#### Lot 4. Offres, dossiers et suivi des paiements

**Réalisé le 31 décembre 2026**, sauf les montants bruts et nets et la courbe des encaissements (P-10). L'annexe décrit l'état d'avant le lot ; l'état actuel est dans `docs/ETAT-DES-FONCTIONS.md`.

*Dépend de : lot 2. Attend une réponse pour une partie : P-10. Décisions 3, 8.*

- **Vérifier** : chaque endroit où un prix s'affiche (vitrine, recherche, comparateur, devis, souscription, contrat, échéancier, tableaux de bord).
- **Corriger**
  - Total calculé et non modifiable ; échéancier contrôlé sur ce total.
  - Suppression de « inclus / en plus » et du filtre correspondant.
  - Frais d'examen du contrat de l'élève, affichés à 25 000 FCFA quelle que soit l'offre.
  - « Impayés » devient « Élèves non soldés ».
  - Offres et échéanciers de démonstration recalculés.
- **Développer**
  - *Gérant* : paiements avec élève, offre, échéance et référence ; solde par élève ; situation des échéances ; refus motivé d'une inscription, avec ouverture du remboursement si l'élève a payé ; pièces exigées par l'offre.
  - *Secrétaire* : tri par ancienneté, distinction entre « en attente » et « en cours d'examen », pièces expirées.
  - *Élève* : référence et date de rapprochement des paiements ; motif du refus et remboursement en cours.
  - *Administrateur* : liste de base des pièces par permis.
- **Reste inchangé jusqu'à la réponse à P-10** : montants bruts et nets, courbe des encaissements.
- **Tester** : même total partout ; un total envoyé par le navigateur est ignoré ; un changement de tarif ne touche pas un contrat signé ; le solde est exact après chaque paiement ; un refus après paiement ouvre un seul remboursement, un refus sans paiement n'en ouvre aucun.
- **Livrables** : parcours de prix cohérent, module « Suivi des paiements ».

#### Lot 5. Séances, absences et disponibilités

**Réalisé le 2 janvier 2027.** L'annexe décrit l'état d'avant le lot ; l'état actuel est dans `docs/ETAT-DES-FONCTIONS.md`.

*Dépend de : lot 3. Décisions 1, 5, 6 et réponses du 2 janvier 2027 (§ 2).*

- **Vérifier** : les quatre cas d'absence du CDC face aux réponses obtenues ; les notifications envoyées.
- **Corriger**
  - Retirer les justificatifs d'absence de l'espace secrétaire.
  - Prévenir le gérant, et pas seulement le moniteur, quand un élève signale une absence.
  - Rendre le point de prise en charge facultatif.
  - Montrer à l'élève ses séances passées.
- **Développer**
  - *Élève* : plages habituelles, relecture de ses signalements.
  - *Moniteur* : saisie de ses disponibilités, demande d'absence.
  - *Gérant* : liste des absences, décision sur l'absence d'un moniteur, remplacement, report ou annulation, créneau libéré proposé à un autre élève, avertissement hors des plages de l'élève.
  - *Super-gérant* : aucun écran prévu ; son accès aux disponibilités n'est pas arbitré et reste celui du CDC.
  - *Données* : origine de chaque annulation et effet sur les heures.
- **Tester** : une séance hors des plages est acceptée avec avertissement ; un chevauchement reste refusé ; l'absence du moniteur ne coûte aucune heure à l'élève ; la secrétaire reçoit un refus.
- **Livrables** : parcours d'absence complet pour l'élève, le moniteur et le gérant.

#### Lot 6. Connexion, comptes et partenariats

*Dépend de : lot 3. Attend une réponse : P-04, P-05, P-06, P-07. Décisions 2, 10.*

- **Vérifier** : le retour à la souscription après connexion ; l'absence de tout mot de passe conservé ou journalisé par Drissman.
- **Corriger**
  - Séparer « Se connecter » et « Créer un compte ».
  - Déplacer les comptes de démonstration sur une page distincte, absente en production.
  - Motif facultatif pour approuver une auto-école.
  - Remplacer les identifiants techniques par des noms dans la page des utilisateurs.
- **Développer**
  - *Élève* : inscription publique.
  - *Super-gérant* : création d'un compte du personnel, avec rôle et site.
  - *Administrateur* : toutes les auto-écoles avec recherche, historique des décisions, menu réorganisé.
- **Limite** : tant que P-04 et P-05 n'ont pas de réponse, ces parcours restent **simulés** et marqués comme tels. Aucun protocole n'est inventé.
- **Tester** : un visiteur ne peut créer qu'un compte élève ; un refus sans motif est bloqué ; l'auto-école n'apparaît dans la vitrine qu'une fois active ; la page de démonstration est introuvable en production.
- **Livrables** : deux parcours distincts, comptes du personnel simulés, historique des partenariats.

#### Jalon MVP

Le MVP est stabilisé quand **toutes** ces conditions sont remplies :

- [ ] Le parcours complet se déroule sans rupture avec le faux backend, sur ordinateur et sur téléphone.
- [ ] Les points P-03 à P-07, P-10, P-15 et N-08, N-09 ont une réponse, ou la partie concernée est explicitement mise en attente.
- [ ] Chaque interdiction du tableau des permissions est testée.
- [ ] Tous les contrôles et tests réussissent, parcours dans le navigateur compris.
- [ ] La liste des évolutions du contrat a été transmise au backend et chaque réponse est enregistrée.
- [ ] Une démonstration est prête : un parcours complet, un test négatif et une preuve réutilisable, comme le demande le CDC (§ 7).

---

### Priorité 2 : préparation du semestre 2

#### Lot 7. Commissions et règlements

*Dépend de : lots 4 et 6. Attend une réponse : P-16, P-17, P-19. Décision 11.*

- **Vérifier** : toutes les données qui utilisent l'ancien calcul, dont les montants nets.
- **Corriger** : supprimer le calcul par paiement et la taxe supposée ; afficher clairement que le taux de démonstration est fictif.
- **Développer** : contrôle du premier versement, au moins égal à la commission ; taux général et taux particulier ; taux figé sur la souscription ; commission réglée avec le premier versement ; suivi par auto-école, élève et période, avec montant généré, réglé, solde et historique.
- **Tester** : premier versement inférieur à la commission refusé, égal accepté ; une seule commission malgré plusieurs versements ou un paiement reçu deux fois ; aucune modification rétroactive ; priorité du taux particulier.
- **Livrables** : suivi des commissions simulé, besoin précis transmis au backend pour le règlement.

#### Lot 8. Formation théorique et quiz

*Dépend de : lot 2. Décision 7.*

- **Vérifier** : les opérations du contrat, déjà complètes sauf pour l'examen blanc.
- **Corriger** : la progression de l'élève, qui affiche des heures de code au lieu d'une validation.
- **Développer**
  - *Étape A, cours* : modules et chapitres, supports, publication et archivage par la secrétaire ; propositions du moniteur ; « Mes cours » de l'élève avec reprise de la lecture.
  - *Étape B, quiz* : banque de questions versionnée, entraînement, examen blanc chronométré, corrections, indicateur Théorie, résultats visibles par le moniteur.
- **Tester** : seul un support publié est visible ; 12/20 valide ; la théorie exige tous les modules **et** un examen blanc réussi ; une question modifiée ne change pas les anciens résultats.
- **Livrables** : chaîne secrétaire → élève → moniteur simulée.

#### Lot 9. Suivi pratique et avis d'aptitude

*Dépend de : lots 3, 5 et 8. Attend une réponse : N-06. Décisions 4, 7.*

- **Vérifier** : la conformité des notes de démonstration au nouveau barème.
- **Corriger** : la rectification d'une note, qui doit suivre le nouveau barème.
- **Développer**
  - *Gérant* : programmation d'une séance de synthèse, suivi théorique et pratique de ses élèves.
  - *Moniteur* : historique, rectification motivée d'une note, avis parmi trois choix, séances recommandées.
  - *Élève* : indicateur Pratique, détail des trois axes, notes et observations par séance.
- **Tester** : avis favorable refusé sans les conditions requises, accepté avec un total de 12/20 même si un axe est faible ; historique et auteurs conservés ; dernière évaluation valide utilisée.
- **Livrables** : chaîne pédagogique complète simulée, jusqu'au gérant.

#### Lot 10. Avenants, résiliations, remboursements et factures

*Dépend de : lots 4 et 7. Attend une réponse : P-10, P-16, N-09.*

- **Vérifier** : la règle comptable du CDC (net dû = encaissements + solde − ajustements).
- **Corriger** : la liste des avenants, aujourd'hui sans détail.
- **Développer** : demande de changement de formule ou de site, avenant accepté par l'élève, séances supplémentaires, frais justifiés (selon P-10), résiliation, cycle complet du remboursement (y compris celui ouvert par un refus au lot 4), factures.
- **Tester** : aucun changement sans acceptation ; anciennes conditions consultables ; solde et heures exacts après chaque opération.
- **Livrables** : cycle de vie du contrat simulé.

#### Lot 11. Examens officiels, résultats et avis

*Dépend de : lots 4, 8 et 9. Décision 3.*

- **Vérifier** : les conditions de présentation : dossier complet, **solde nul**, théorie validée, avis favorable.
- **Corriger** : l'étape « Prêt pour l'examen », sans détail aujourd'hui.
- **Développer** : sessions officielles, décision du gérant, conditions visibles par l'élève, import et prévisualisation des résultats, publication par le super-gérant, résultat de l'élève, dépôt et tri des avis.
- **Tester** : présentation refusée si une condition manque ; fichier déjà importé refusé ; aucun résultat visible avant publication ; un seul avis par inscription.
- **Livrables** : parcours d'examen simulé.

#### Lot 12. Géolocalisation et itinéraires

*Dépend de : lots 3 et 5.*

- **Vérifier** : les conditions du fournisseur de cartes.
- **Corriger** : le point de rendez-vous, aujourd'hui saisi en texte libre à chaque séance.
- **Développer** : point de prise en charge par élève, itinéraire du moniteur, tournées, temps de trajet dans la recherche de créneaux, consentement du moniteur, positions par site et par réseau, historique des déplacements.
- **Tester** : aucune position sans consentement ni hors service ; position ancienne signalée ; accès limité au bon périmètre.
- **Livrables** : écrans et parcours simulés, avec des positions fictives identifiées.

#### Lot 13. Fonctionnement hors connexion

*Dépend de : lots 5, 8 et 9. Attend une réponse : P-20, P-21. Décision 12, inchangée.*

- **Vérifier** : les données réellement nécessaires sur l'appareil.
- **Corriger** : rien, la fonction est absente.
- **Développer**
  - *Étape A* : consultation du planning, des tarifs et de la grille d'évaluation, avec la date de synchronisation.
  - *Étape B* : observations du moniteur en brouillon, puis envoi au retour du réseau.
  - *Selon P-20* : cours téléchargés, absence en file d'attente, brouillon de clôture.
- **Tester** : coupure pendant un envoi, envoi répété, donnée modifiée entre-temps, effacement à la déconnexion.
- **Livrables** : consultation et brouillons simulés.

#### Lot 14. Gouvernance du réseau et de la plateforme

*Dépend de : lots 3, 6 et 7. Attend une réponse : N-07. Lot ajouté pour regrouper des exigences du CDC restées sans lot.*

- **Vérifier** : les indicateurs consolidés, sans élève ni montant compté deux fois.
- **Corriger** : la comparaison des sites, limitée à trois sites et un critère.
- **Développer**
  - *Super-gérant* : paiements consolidés par site et par offre, comparaison des sites, délégations temporaires.
  - *Administrateur* : suspension d'un compte, motif avant l'accès à un dossier, journal d'audit, litiges, paramètres généraux.
- **Tester** : isolation entre organisations ; accès refusé sans motif ; délégation expirée sans effet.
- **Livrables** : espaces super-gérant et administrateur complets, simulés.

---

### Priorité 3 : intégration avec le backend

Chantier transversal, ouvert dès que le backend fournit un environnement de test. Pour chaque fonction :

- **Vérifier** : que l'opération livrée correspond au contrat convenu.
- **Corriger** : les écarts, sans contournement dans le frontend.
- **Développer** : la configuration du vrai backend, sans retirer la simulation.
- **Tester** : le même parcours que dans la simulation, avec ses erreurs et ses refus.
- **Livrables** : passage de « en attente d'intégration » à « opérationnelle » dans le registre, avec la preuve du test.

Ordre proposé : connexion, vitrine et offres, souscription et dossier, paiement, planning. C'est l'ordre du parcours MVP.

---

## 7. Risques et points d'attention

### 7.1 Nouveaux points qui demandent votre avis

Ces points ne rouvrent aucune décision. Ils signalent des cas que le PDF ne traite pas.

| Réf. | Constat | Question | Lot |
|---|---|---|---|
| **N-01** | *Répondu le 31 décembre* : le premier versement ne peut pas être inférieur à la commission | Aucune | 7 |
| **N-02** | *Répondu le 31 décembre* : un refus conduit au remboursement. Le sort de la commission relève de P-16 | Voir N-09 | 4, 10 |
| **N-03** | *Répondu le 2 janvier* : un justificatif tardif ne rend aucune heure. L'état « absence justifiée » disparaît, C-11 est définitif | Aucune | 5 |
| **N-04** | L'écran des commissions affichera l'ancienne règle jusqu'au lot 7 | Le laisser, le masquer, ou avancer le lot 7 ? | 7 |
| **N-05** | Le CDC cite les offres promotionnelles (§ 6.2.1) sans aucune exigence détaillée | Font-elles partie du périmètre ? Aucun lot ne les développe pour l'instant | À définir |
| **N-06** | Les Besoins demandent de « valider les étapes de progression pédagogique », sans définir ces étapes | Quelles sont ces étapes ? | 9 |
| **N-07** | Le CDC prévoit des « paramètres généraux de la plateforme » (EF-SADM-006), sans liste | Lesquels ? | 14 |
| **N-08** | Les notes se saisissent pendant la séance. Un moniteur peut la clôturer sans avoir noté | Bloquer la clôture, ou autoriser la saisie après ? | 2 |
| **N-09** | Le contrat fait valider chaque remboursement par le super-gérant, en le signalant comme une hypothèse | Après un refus, le remboursement est-il total et automatique, ou validé par le super-gérant ? | 4, 10 |

### 7.2 Risques

| Risque | Effet | Mesure prévue |
|---|---|---|
| Le backend a déjà codé l'ancien contrat | Reprises coûteuses sur les droits, les absences et les commissions | Transmettre le PDF maintenant et la liste des évolutions à la fin du lot 2 |
| Réponses tardives à P-04 et P-05 | Connexion impossible en conditions réelles | Les demander dès maintenant ; garder la simulation |
| Régressions dans des parcours déjà testés | Perte de stabilité du MVP | Petits lots, tests complets à chaque fois |
| Confusion entre simulation et réalité | Démonstration trompeuse | Registre des états et données fictives identifiées |
| Tests d'intégration prévus à partir de janvier 2027 (CDC § 7), dates de fin non fixées | Priorités difficiles à arbitrer | Fixer la date du jalon MVP |

---

## 8. Annexe : chaque exigence ouverte et son lot

### Lot 2 (13)

| Exigence | Source | État actuel |
|---|---|---|
| Suppression du compte « Gérant et moniteur » | Rapport 9.7 (second) | Partielle |
| Recherche par ville, quartier, position et permis | Rapport 2.1c ; CDC VIS-001, VIS-004 | Partielle |
| Bouton Retour sur la consultation des offres | Rapport 2.2 | Absente |
| Comparaison des offres | CDC VIS-006 | Partielle |
| Profil : consulter, puis Modifier, Enregistrer ou Annuler | Rapport 2.7 ; CDC ELV-001 | Absente |
| Champ « Choisir un fichier » permanent | Rapport 2.8 | Absente |
| Section des pièces avec statuts et remplacement | Rapport 2.8 ; CDC ELV-003 | Partielle |
| « Inscriptions à valider » et « Valider l'inscription » | Rapport 5.3e, 5.8b | Absente |
| « Séances du jour » devient « Planning du site » | Rapport 5.3d | Absente |
| Replanifier ou annuler une séance | CDC GER-010 | Partielle |
| Saisie des notes pendant la séance | CDC RM-MON-001 | Partielle |
| Nombre de sites cliquable | Rapport 6.2a | Absente |
| Indicateurs cliquables et recentrés | Rapport 9.1 | Absente |

### Lot 3 (14)

| Exigence | Source | État actuel |
|---|---|---|
| Affectation du personnel réservée au super-gérant | Rapport 5.9 ; CDC SG-003 | Absente |
| Un gérant, un seul site | Rapport 5.2 ; CDC 3.2.5 | Partielle |
| Moniteur : voir ses habilitations et ses sites | CDC MON-001 | Absente |
| Fin du moniteur permanent sur l'inscription | Rapport 5.8a | Absente |
| Suivre l'utilisation et la disponibilité des véhicules | Rapport 5.3d | Partielle |
| Moniteur : liste de ses élèves | Besoins 3.3 | Partielle |
| Modifier la fiche du site : horaires, adresse, contacts | CDC GER-001, SG-002 | Absente |
| Véhicule en maintenance exclu du planning | Rapport 5.4 ; CDC GER-012 | Partielle |
| Désactiver un véhicule qui a un historique | Rapport 5.4 | Absente |
| Menu du super-gérant avec la flotte | Rapport 6.3 | Absente |
| Fiche détaillée d'un site | Rapport 6.4 ; CDC SG-002 | Absente |
| Liste globale du personnel et affectations | Rapport 6.5 ; CDC SG-003 | Partielle |
| Voir toute la flotte du réseau | Rapport 6.6 ; CDC SG-005 | Absente |
| Super-gérant : ajouter ou réaffecter un véhicule | Rapport 6.6 | Absente |

### Lot 4 (11)

| Exigence | Source | État actuel |
|---|---|---|
| Prix total calculé par le serveur | Rapport 5.7 | Absente |
| Préciser les pièces exigées par l'offre | CDC GER-003 | Absente |
| Admin : liste de base des pièces par permis | CDC SEC-002, SADM-006 | Absente |
| Distinguer « En attente » et « En cours d'examen » | Rapport 7.2b ; CDC SEC-001 | Absente |
| Filtrer les dossiers par ancienneté | CDC SEC-001 | Absente |
| Pièces expirées signalées | CDC SEC-002, RM-SEC-002 | Partielle |
| Refuser une inscription avec un motif | Rapport 7.2e, 5.8b ; CDC ELV-004 | Absente |
| Élève : historique et reçus | CDC ELV-009 | Partielle |
| Gérant : historique avec élève, offre, échéance et référence | Rapport 5.3a, 5.6a | Absente |
| Gérant : récapitulatif et soldes par élève | Rapport 5.6b ; CDC GER-007 | Partielle |
| Graphique des encaissements accompagné de l'historique | Rapport 5.3g | Partielle |

### Lot 5 (10)

| Exigence | Source | État actuel |
|---|---|---|
| Recherche de créneaux croisés | CDC GER-008 | Partielle |
| Gérant : consulter les absences signalées | CDC GER-010 ; Besoins 3.5 | Absente |
| Réattribuer un créneau libéré à un autre élève | CDC GER-010 ; Besoins 3.5 | Absente |
| Absences et justificatifs suivis par le gérant | Rapport 7.3 ; CDC SEC-003 | Absente |
| Élève : signaler une absence, joindre un justificatif | CDC ELV-015, RM-008 | Partielle |
| Moniteur : signaler sa propre absence | CDC GER-010 | Absente |
| Élève : séances passées et à venir | CDC ELV-014 | Partielle |
| Élève : déclarer ses disponibilités | CDC ELV-013 ; Besoins 3.2 | Absente |
| Disponibilités et congés des moniteurs | CDC GER-002 | Partielle |
| Super-gérant : disponibilités des moniteurs (droit non arbitré) | Rapport 6.5 | Absente |

### Lot 6 (7)

| Exigence | Source | État actuel |
|---|---|---|
| Admin : gérer l'auto-école plutôt que révoquer le super-gérant isolément | Rapport 9.4 ; CDC SADM-004 | Absente |
| Parcours de connexion réel | Rapport 2.4 ; CDC RM-015 | Absente |
| Création de compte distincte, avec retour à la souscription | Rapport 2.4 ; CDC VIS-008 | Absente |
| Comptes de test séparés du parcours normal | Rapport 2.4c | Absente |
| Toutes les auto-écoles, avec recherche | Rapport 9.3 | Partielle |
| Historique du partenariat (conditions : P-19, lot 7) | Rapport 9.3, 9.5 | Absente |
| Menu de l'administrateur réorganisé | Rapport 9.6 | Absente |

### Lot 7 (3)

| Exigence | Source | État actuel |
|---|---|---|
| Barème versionné et commissions calculées | CDC SADM-006, SADM-007 | Partielle |
| Commissions par auto-école et par période | Rapport 9.5 ; CDC SADM-007 | Absente |
| Commissions réglées et restant dues | Rapport 9.5 | Absente |

### Lot 8 (15)

| Exigence | Source | État actuel |
|---|---|---|
| Tableau de bord secrétaire avec cours publiés | Rapport 7.6 | Partielle |
| Secrétaire : modules et chapitres ordonnés | CDC SEC-005 ; Rapport 7.4b | Absente |
| Secrétaire : ajouter, modifier, publier et archiver un cours | CDC SEC-006 ; Rapport 7.4a, c, d | Absente |
| Secrétaire : retrouver les cours publiés | Rapport 7.4e | Absente |
| Moniteur : proposer un support | CDC MON-010 | Absente |
| Secrétaire : relire, publier ou renvoyer un support proposé | CDC SEC-007 | Absente |
| Élève : « Mes cours », par chapitre | Rapport 2.6 ; CDC ELV-010 | Absente |
| Position de lecture mémorisée | CDC ELV-010 | Absente |
| Un cours publié ou modifié se retrouve chez l'élève | Rapport 7.5 | Absente |
| Secrétaire : banque de questions de quiz, versionnée | CDC SEC-008 | Absente |
| Élève : quiz d'entraînement | CDC ELV-011 | Absente |
| Élève : examen blanc chronométré, sur 20, validé à 12 | CDC ELV-011, RM-010 | Absente |
| Élève : corrections commentées et résultats passés | CDC ELV-012 | Absente |
| Élève : progression théorique, modules validés et restants | CDC ELV-012 | Absente |
| Moniteur : résultats théoriques de ses élèves | CDC MON-006 | Absente |

### Lot 9 (9)

| Exigence | Source | État actuel |
|---|---|---|
| Rectifier une note avec motif et historique | CDC MON-007, RM-003 | Absente |
| Moniteur : historique et évolution d'un élève | CDC MON-008 | Absente |
| Élève : évolution sur les trois axes et seuils | CDC ELV-016 | Partielle |
| Élève : note et observations de chaque séance | CDC ELV-016 ; Besoins 3.2 | Absente |
| Avis d'aptitude : favorable, ajournement ou report | CDC MON-009, RM-MON-002 | Absente |
| Recommander des séances supplémentaires | CDC MON-009 ; Besoins 3.3 | Absente |
| Gérant : progression théorique et pratique de ses élèves | CDC GER-014 | Absente |
| Valider des étapes de progression pédagogique | Besoins 3.3 | Absente |
| Chaîne pédagogique : secrétaire, élève, moniteur, gérant | Rapport 4 | Partielle |

### Lot 10 (7)

| Exigence | Source | État actuel |
|---|---|---|
| Gérant : organiser les séances supplémentaires recommandées | CDC GER-014 ; Besoins 3.5 | Absente |
| Factures | CDC périmètre ; Besoins 4.5 | Absente |
| Gérant : ajouter des frais justifiés | CDC GER-007, RM-GER-003 | Absente |
| Annuler ou résilier une inscription active | Rapport 5.8b ; CDC GER-006 | Absente |
| Rembourser un élève | Rapport 5.8b ; CDC ELV-009 | Absente |
| Élève : contrat, avenants et heures | CDC ELV-005 | Partielle |
| Changement de formule ou transfert de site, avec avenant | CDC ELV-006, GER-006 | Absente |

### Lot 11 (7)

| Exigence | Source | État actuel |
|---|---|---|
| Consultation des avis | CDC VIS-007 | Partielle |
| Super-gérant : sessions officielles | CDC SG-006 | Absente |
| Gérant : décider la présentation d'un élève | CDC GER-014, RM-012 | Absente |
| Élève : sessions à venir et conditions remplies | CDC ELV-017 | Partielle |
| Importer, contrôler et publier les résultats | CDC SG-007, SG-008, RM-SG-001 | Absente |
| Élève : résultat officiel | CDC ELV-018 | Absente |
| Élève : déposer un avis en fin de formation | CDC ELV-019, RM-ELV-002 | Absente |

### Lot 12 (5)

| Exigence | Source | État actuel |
|---|---|---|
| Gérant : points de prise en charge et tournées | CDC GER-011 | Partielle |
| Moniteur : itinéraire et durée estimée | CDC MON-003 | Partielle |
| Position GPS des véhicules, par site et pour tout le réseau | CDC GER-013, SG-005 | Absente |
| Moniteur : consentement au suivi GPS | CDC RM-013 | Absente |
| Historique des déplacements | Besoins 3.5, 3.6 | Absente |

### Lot 13 (1)

| Exigence | Source | État actuel |
|---|---|---|
| Mode hors connexion | CDC RM-014, ELV-010, ELV-014, MON-004 | Absente |

### Lot 14 (9)

| Exigence | Source | État actuel |
|---|---|---|
| Délégations temporaires entre sites | CDC SG-003 | Absente |
| Suspendre ou réactiver un compte utilisateur | CDC SADM-003 ; Besoins 3.7 | Absente |
| Motif obligatoire avant l'accès exceptionnel d'un admin à un dossier | CDC RM-SADM-001, SADM-001 | Absente |
| Journal d'audit consultable | CDC RM-002 | Absente |
| Comparer les sites, avec plusieurs critères | Rapport 6.2b, e | Partielle |
| Paiements consolidés : globaux et par site | Rapport 6.2c, 6.7 ; CDC SG-004 | Absente |
| Suivi des paiements par offre | Rapport 6.2d, 6.7c | Absente |
| Traitement des litiges | CDC SADM-008 | Absente |
| Paramètres généraux de la plateforme | CDC SADM-006 ; Besoins 3.7 | Absente |

### Écartées par les arbitrages (2)

| Exigence | Source | Décision |
|---|---|---|
| Dépenses : carburant, vidange, entretien | Revue du frontend 5.3b, 5.6c, 6.7d | 8 |
| État intermédiaire « accord de principe » | Revue du frontend 9.2 | 10 |

« Rapport » désigne la revue du frontend. Les codes du CDC sont abrégés : « GER-002 » signifie EF-GER-002.
