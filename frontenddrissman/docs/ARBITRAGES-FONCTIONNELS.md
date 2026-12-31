# Drissman : arbitrages fonctionnels de référence

| | |
|---|---|
| **Version** | 1.0, 30 décembre 2026 |
| **Destinataires** | Équipe backend et équipe frontend |
| **Objet** | Règles fonctionnelles retenues à l'issue des 13 questions d'arbitrage, et écarts avec le cahier des charges |
| **Effet sur l'existant** | Aucun à ce stade : ni le code, ni les contrats d'API, ni le cahier des charges n'ont été modifiés |

## 1. Comment lire ce document

### 1.1 Règle de priorité

**Les décisions validées ici s'appliquent au projet, même lorsqu'elles contredisent le cahier des charges.** Le cahier des charges reste la référence pour tout ce que ce document ne traite pas.

En cas de contradiction, l'ordre est le suivant :

1. les décisions validées de ce document ;
2. le cahier des charges et le document « Besoins fonctionnels » ;
3. les notes techniques antérieures, dont [DECISIONS.md](DECISIONS.md) (voir § 8).

Si le cahier des charges et les Besoins se contredisent sur un sujet non traité ici, la question est posée au responsable fonctionnel.

### 1.2 Trois statuts à ne pas confondre

| Statut | Signification | Peut-on développer ? |
|---|---|---|
| **Décision validée** | Règle explicitement retenue | Oui, une fois l'évolution de contrat convenue si elle est nécessaire |
| **Divergence (D-xx)** | Décision validée qui remplace une disposition du cahier des charges | Oui : c'est la décision qui s'applique |
| **Point à confirmer (P-xx)** | Aucune décision prise. La question est posée sans réponse suggérée | Non, pour la partie concernée |

### 1.3 Abréviations

- **CDC** : cahier des charges (`Cahier_des_charges_drissman_final.pdf`). Les codes `RM-…` désignent ses règles métier, les codes `EF-…` ses exigences fonctionnelles.
- **Besoins** : `Drissman_Besoins_fonctionnels.pdf`.
- **Contrat** : contrat d'API officiel `api/drissman-openapi.yaml`, version 1.0.0-rc.1. Les noms comme `createAssignment` sont ses identifiants d'opération.
- **Faux backend** : programme local qui simule le backend pour développer et tester le frontend.

Les évolutions de contrat sont décrites comme des **besoins**. Le nom et la forme des opérations restent à convenir avec l'équipe backend.

---

## 2. Vue d'ensemble

### 2.1 Les 13 décisions

| N° | Sujet | Décision en une phrase | Rapport au CDC | Contrat à faire évoluer |
|---|---|---|---|---|
| [1](#q1) | Personnel | Seul le super-gérant affecte et retire le personnel d'un site | Précise, et diverge (D-01, D-02) | Oui |
| [2](#q2) | Comptes | Connexion pour tous, inscription publique réservée aux élèves | Complète | Oui, avec le Kernel |
| [3](#q3) | Prix | Total = formation + frais d'examen, calculé par le serveur | Diverge (D-03, D-04) | Oui |
| [4](#q4) | Moniteur et élève | Pas de moniteur permanent ; une séance de synthèse évalue l'élève | Diverge (D-05, D-06) | Oui |
| [5](#q5) | Absences | Le gérant gère toutes les absences ; le justificatif de l'élève est une information | Diverge (D-07, D-08) | Oui |
| [6](#q6) | Disponibilités de l'élève | Déclarées par l'élève, indicatives, jamais bloquantes | Conforme et précisée | Oui |
| [7](#q7) | Compétences | Deux indicateurs, Théorie et Pratique ; trois axes pratiques 6 / 8 / 6 | Diverge (D-06) | Oui |
| [8](#q8) | Finances du site | Suivi des paiements et des soldes, sans dépenses | Précise | Oui |
| [9](#q9) | Véhicules | Le super-gérant administre le parc ; le gérant gère la disponibilité | Diverge (D-09) | Oui |
| [10](#q10) | Partenariats | En attente, actif ou refusé ; motif facultatif à l'approbation | Diverge (D-10) | Oui |
| [11](#q11) | Commissions | Une commission unique par souscription, sur le prix total | Diverge (D-11, D-12) | Oui |
| [12](#q12) | Hors connexion | Limité à ce que prévoient les documents | Diverge sur un point (D-13) | À étudier |
| [13](#q13) | Stratégie | MVP d'abord, puis tout le périmètre | Conforme | Méthode définie |

### 2.2 Les 13 divergences avec le cahier des charges

| Réf. | Ce que prévoit le CDC | Ce qui s'applique désormais | Références CDC |
|---|---|---|---|
| **D-01** | Un moniteur peut intervenir sur plusieurs sites | Un moniteur est affecté à un seul site à la fois | § 2.1.1, EF-MON-001 |
| **D-02** | Le gérant enregistre les disponibilités des moniteurs | Le moniteur renseigne ses disponibilités, le gérant les consulte | EF-GER-002 |
| **D-03** | Frais d'examen inclus dans le tarif ou en supplément | Les frais d'examen s'ajoutent toujours au prix de la formation | EF-VIS-005, EF-GER-003 |
| **D-04** | Présentation à l'examen si la situation financière est conforme aux règles contractuelles | Dossier d'examen soumis seulement après règlement intégral | RM-012, RM-GER-002, EF-GER-014 |
| **D-05** | Existence d'un « moniteur référent » et d'élèves affectés à un moniteur | Aucun lien permanent ; le lien naît d'une séance | RM-012, EF-GER-002, EF-MON-006 |
| **D-06** | Barème pratique 5 / 8 / 7 | Barème pratique 6 / 8 / 6 | RM-011, RM-MON-002, EF-ELV-016, EF-MON-007 |
| **D-07** | Un justificatif validé rend les heures à l'élève | Le justificatif est une information, ni acceptée ni refusée | RM-008, RM-ELV-003, EF-SEC-003 |
| **D-08** | Le secrétaire qualifie l'absence justifiée | Le secrétaire n'intervient pas dans les absences | EF-SEC-003 |
| **D-09** | Le gérant enregistre les véhicules ; le super-gérant consulte la flotte | Seul le super-gérant ajoute, affecte, transfère et désactive un véhicule | EF-GER-012, EF-SG-005 |
| **D-10** | Motif obligatoire pour approuver comme pour rejeter | Motif facultatif pour approuver, obligatoire pour refuser | EF-SADM-002 |
| **D-11** | Commission calculée à chaque encaissement validé | Commission calculée une seule fois, à la souscription | EF-SADM-007 |
| **D-12** | Base : montant hors taxes encaissé | Base : montant total de l'offre souscrite, sans calcul de taxe | RM-SADM-002, EF-SADM-006, EF-SADM-007 |
| **D-13** | Hors connexion : planning, supports de cours, grille d'évaluation | Les coûts et informations tarifaires s'ajoutent à la liste | RM-014 |

Deux décisions sont **à rapprocher du CDC avant développement**, sans que la contradiction soit certaine : la création des comptes du personnel (P-05) et le contenu de l'état financier du gérant (P-10).

---

## 3. Détail des 13 décisions

<a id="q1"></a>
### Question 1. Affectation du personnel aux sites

**Disposition initiale**
- CDC : le gérant consulte le personnel de son site, affecte les moniteurs « aux élèves ou aux séances » et enregistre leurs disponibilités et indisponibilités (EF-GER-002). Le super-gérant nomme les gérants, accorde des délégations et révoque les accès (EF-SG-003). Les moniteurs peuvent intervenir sur différents sites (§ 2.1.1).
- Le CDC ne dit pas explicitement qui affecte un moniteur ou un secrétaire à un site.
- Contrat : `createAssignment` est ouvert au gérant et au super-gérant ; `revokeAssignment` au super-gérant seul.

**Décision validée**
- Seul le super-gérant affecte un membre du personnel à un site ou retire cette affectation, notamment pour les moniteurs et les secrétaires.
- Le gérant consulte uniquement le personnel de son site.
- Un moniteur est affecté à un seul site à la fois. **(D-01)**
- Les moniteurs travaillent habituellement du lundi au samedi.
- Les moniteurs renseignent leurs disponibilités ; le gérant les consulte pour organiser les séances. **(D-02)**
- Pour planifier, le gérant choisit l'élève, le moniteur, la date et l'heure, et le point de prise en charge lorsque c'est nécessaire.

**Justification**
Les échanges n'expriment pas de motif détaillé. La décision distingue l'affectation administrative à un site, qui relève du super-gérant, de l'organisation des séances, qui relève du gérant.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : retrait de l'affectation dans l'espace gérant ; affectation et retrait dans l'espace super-gérant ; saisie des disponibilités dans l'espace moniteur.
- *Permissions* : l'affectation tentée par un gérant est refusée, pas seulement masquée.
- *Données* : une affectation active au plus par moniteur.

**Implications pour le backend**
- Retirer le gérant des acteurs de `createAssignment`.
- Refuser une seconde affectation active d'un même moniteur.
- Ouvrir au moniteur l'écriture de ses propres disponibilités (`setInstructorAvailability`, aujourd'hui réservé au gérant).
- `LessonCreate.meetingPoint` est obligatoire au contrat, alors que le point de prise en charge ne s'indique que lorsque c'est nécessaire.

**À confirmer** : P-01, P-02, P-03.

---

<a id="q2"></a>
### Question 2. Connexion et création des comptes

**Disposition initiale**
- CDC : l'authentification et les identités sont déléguées au Kernel Yowyob, sans mot de passe stocké dans Drissman (RM-015, EF-ELV-001). La réimplémentation de la gestion des comptes est proscrite sans justification technique explicite (§ 6.1.1).
- Aucun document ne décrit la création des comptes du personnel.
- Contrat : aucune opération de connexion ni de création de compte. Dans le frontend actuel, « Se connecter » et « Créer un compte » mènent au même endroit.

**Décision validée**
- Deux parcours distincts : une page publique de **connexion** pour tout utilisateur ayant un compte, et une **création de compte** publique réservée aux élèves.
- Le super-gérant crée ou provisionne les comptes des gérants, moniteurs et secrétaires : il renseigne leurs informations, choisit le rôle et les affecte à un site.
- Les accès sont transmis au membre du personnel par un mécanisme sécurisé.
- Le matricule peut servir d'identifiant de connexion, **jamais de mot de passe**.
- Les comptes administrateur et super-gérant sont administrés de manière contrôlée, sans inscription publique.
- Les comptes de démonstration sont sur une page distincte, réservée à la démonstration ou au développement.

**Justification**
Les autres catégories d'utilisateurs ne doivent pas pouvoir créer librement leur compte. Les comptes de démonstration ne doivent pas se mêler au parcours public.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : page de connexion, page d'inscription de l'élève, formulaire de création d'un membre du personnel, page de démonstration séparée.
- *Permissions* : création d'un compte du personnel par le super-gérant, dans son organisation.
- *Données* : identité, rôle, site et, le cas échéant, matricule du membre du personnel.

**Implications pour le backend**
Le protocole d'authentification **ne doit pas être inventé**. L'équipe backend doit fournir, avec l'équipe Kernel :
- les points d'accès disponibles et le format des requêtes et réponses ;
- la gestion des sessions et des jetons ;
- le provisionnement des comptes ;
- la gestion et l'activation des mots de passe.

**À confirmer** : P-04, P-05, P-06, P-07.

---

<a id="q3"></a>
### Question 3. Prix total d'une formule

**Disposition initiale**
- CDC : l'offre indique un tarif total et des frais d'examen « inclus ou montant additionnel à prévoir » (EF-VIS-005), « inclus ou en sus » (EF-GER-003). La somme des échéances est égale au montant net total (RM-GER-001). La souscription fige les tarifs (RM-004, EF-ELV-002).
- Contrat : `trainingPrice`, `examFee`, `examFeeIncluded` et `totalPrice` sont transmis séparément. Dans le frontend, le total est saisi à la main.

**Décision validée**
- **Total à payer = prix de la formation + frais d'examen.** **(D-03)** Exemple : 250 000 + 50 000 = 300 000 FCFA.
- Le serveur est la source de vérité du total. Le frontend l'affiche sans permettre de le modifier.
- Le gérant modifie le prix de la formation et les frais d'examen selon ses droits.
- Les montants convenus à la souscription sont conservés dans le contrat de l'élève ; un changement de tarif ultérieur ne les modifie pas.
- L'échéancier reste cohérent avec le total contractuellement dû.
- Le dossier d'examen n'est soumis qu'après **règlement intégral** des sommes dues. **(D-04)**
- L'auto-école encaisse, organise les démarches et paie les organismes. Drissman enregistre les versements, affiche le total dû et suit les échéances et les soldes.

**Justification**
Les frais d'examen sont une enveloppe globale (timbres, dépôts officiels, visites médicales ou psychotechniques, photographies et autres formalités). Drissman n'a pas vocation à gérer ces prestations une par une.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : total calculé dans le formulaire d'offre ; mêmes montants dans la vitrine, le comparateur, le devis, le contrat et l'échéancier. La distinction « inclus / en plus » et le filtre de recherche correspondant n'ont plus d'objet.
- *Traitements* : contrôle de l'échéancier sur le total calculé.
- *Données* : prix de la formation, frais d'examen et total figés au contrat.

**Implications pour le backend**
- Calculer `totalPrice` et ne pas accepter une valeur envoyée par le client.
- `examFeeIncluded` perd son utilité dans `OfferInput`, `Offer` et `PublicOffer`.
- `getExamEligibility` et `createPresentation` : la condition `accountCompliant` signifie désormais « solde nul ».

---

<a id="q4"></a>
### Question 4. Relation entre le moniteur et l'élève

**Disposition initiale**
- CDC : le gérant affecte les moniteurs « aux élèves ou aux séances » (EF-GER-002) ; l'avis d'aptitude vient du « moniteur référent » (RM-012) ; il suppose une évaluation pratique de synthèse (RM-MON-002), que le CDC ne définit pas autrement. Le moniteur n'accède qu'aux élèves qui lui sont affectés (EF-MON-006).
- Besoins : affectation des moniteurs « aux élèves et aux séances pratiques ».
- Contrat : `assignInstructor` et `Enrollment.instructor` créent un lien permanent.

**Décision validée**
- Aucun moniteur n'est attribué de façon permanente à un élève. Le lien naît des séances programmées, et un élève peut travailler avec plusieurs moniteurs. **(D-05)**
- Un moniteur consulte les élèves avec lesquels il a des séances passées ou à venir, pas tous les élèves du site.
- Une **séance d'évaluation pratique de synthèse** existe. Le gérant la programme, choisit le moniteur responsable et indique explicitement son objectif d'évaluation globale.
- Le moniteur y note les trois axes (barème à la [question 7](#q7)) et donne un avis : **favorable**, **nécessite davantage de séances**, ou **report** de l'évaluation ou de la présentation à l'examen.
- Le gérant garde la décision finale d'inscription à l'examen, comme au CDC (RM-012, RM-MON-003).
- L'historique des évaluations et de leurs auteurs est conservé. La dernière évaluation valide sert de référence.

**Justification**
Un même élève peut suivre sa formation avec différents moniteurs ; l'association se fait donc au niveau de la séance.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : retrait du choix d'un moniteur sur l'inscription ; liste des élèves du moniteur construite à partir de ses séances ; choix entre séance ordinaire et séance de synthèse.
- *Permissions* : accès du moniteur déterminé par ses séances.
- *Données* : type de séance ; auteur de chaque évaluation.

**Implications pour le backend**
- Retirer `assignInstructor` et `Enrollment.instructor`.
- Permettre de lister les élèves d'un moniteur ; aujourd'hui, seule la liste de ses séances existe (`listMyLessons`).
- Distinguer le type de séance dans `LessonCreate` et `Lesson`.
- Indiquer l'auteur dans `Evaluation`, qui ne le porte pas.
- Les trois avis existent déjà dans le contrat : `FAVORABLE`, `MORE_LESSONS`, `POSTPONED`.

**À confirmer** : P-08, P-09.

---

<a id="q5"></a>
### Question 5. Gestion des absences

**Disposition initiale**
- CDC, quatre cas (RM-008) : absence signalée dans les délais, heures rendues ; absence justifiée par une pièce validée, heures rendues ; annulation tardive, heures décomptées selon l'offre ; absence non justifiée, heures décomptées en totalité.
- Une annulation à moins de 24 heures est tardive, sauf justificatif valide sous 48 heures (RM-ELV-003). Le secrétaire qualifie l'absence justifiée (EF-SEC-003). Le gérant consulte les signalements et replanifie (EF-GER-010).
- Le CDC ne prévoit pas de décision sur l'absence d'un moniteur, ni son effet sur les heures de l'élève.
- Contrat : `decideAbsence` est réservé au secrétaire.

**Décision validée, absence de l'élève**
- L'élève signale son indisponibilité, avec une explication et éventuellement un justificatif.
- Le justificatif est une **information complémentaire**, pas une demande à accepter ou à refuser. **(D-07)**
- L'information est transmise au gérant et au moniteur concerné.
- Le gérant décide des mesures de réorganisation.
- Une absence imputable à l'élève peut entraîner la déduction de la séance, selon les conditions de son offre.

**Décision validée, absence du moniteur**
- Le moniteur signale son indisponibilité et fournit les informations justificatives nécessaires.
- Le gérant **accepte ou refuse** la demande.
- En cas de refus, le moniteur est informé.
- En cas d'acceptation, le gérant et les élèves concernés sont notifiés ; le gérant peut affecter un autre moniteur disponible ; à défaut, la séance est reprogrammée ou annulée.

**Décision validée, effet sur les heures**

| Origine de l'annulation | Effet |
|---|---|
| Imputable à l'élève | La séance peut être déduite, selon les conditions de l'offre |
| Imputable à l'auto-école | La séance n'est pas déduite |

L'origine de l'annulation est conservée dans les données. Le secrétaire n'intervient ni dans les absences ni dans la réorganisation. **(D-08)**

**Justification**
L'élève est un client adulte : il informe, il ne demande pas d'autorisation. Le moniteur est un employé : son absence demande une décision. Le gérant est responsable de la planification.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : suivi des absences dans l'espace gérant ; demande d'absence dans l'espace moniteur ; retrait des justificatifs d'absence de l'espace secrétaire. Les pièces du dossier d'inscription restent au secrétaire.
- *Traitements* : notifications au gérant, au moniteur et aux élèves ; effet sur les heures selon l'origine.
- *Données* : origine de l'annulation ; état et décision de la demande du moniteur.

**Implications pour le backend**
- Retirer la décision sur le justificatif de l'élève (`decideAbsence`) et les états qui en dépendent (`JUSTIFIED`, `JUSTIFICATION_REJECTED`).
- Retirer le secrétaire de `listAbsenceReports` et `downloadJustification`.
- Prévoir la demande d'absence du moniteur et la décision du gérant.
- Enregistrer l'origine : `cancelLesson` ne reçoit aujourd'hui qu'un motif.

**À confirmer** : P-11, P-12, P-13, P-14.

---

<a id="q6"></a>
### Question 6. Disponibilités des élèves

**Disposition initiale**
- CDC : l'élève saisit ses plages hebdomadaires, transmises au gérant sans réservation automatique (EF-ELV-013). La recherche de créneaux tient compte d'un élève disponible (EF-GER-008).
- Besoins : le gérant consulte les disponibilités communiquées par les élèves.
- Contrat : fonction absente. **Sur ce point, c'est le contrat qui s'écarte du CDC.**

**Décision validée**
- L'élève déclare et modifie ses plages horaires habituelles.
- Elles sont **indicatives**. Le gérant peut planifier en dehors : le système l'avertit, la planification reste possible et l'élève est informé.
- Si l'élève est réellement indisponible, il signale son indisponibilité pour cette séance ([question 5](#q5)).
- Les disponibilités habituelles et les indisponibilités ponctuelles sont deux notions distinctes.
- Sans plage déclarée, l'élève est considéré comme disponible.
- Un chevauchement avec une séance déjà programmée reste **bloquant** (RM-007).
- L'élève voit les siennes ; le gérant voit celles des élèves de son site ; le moniteur voit seulement ce qui est nécessaire à ses séances.

**Justification**
Le gérant a besoin de ces informations pour organiser les séances, sans que la planification soit bloquée par des préférences.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : saisie dans l'espace élève ; consultation et avertissement dans l'espace gérant.
- *Données* : plages hebdomadaires de l'élève.

**Implications pour le backend**
- Ajouter l'écriture et la lecture par l'élève, et la lecture par le gérant dans son site. Le format `WeeklySlot` existe déjà pour les moniteurs.
- Une planification hors des plages réussit, avec un avertissement distinct de l'erreur `SCHEDULE_CONFLICT`.

---

<a id="q7"></a>
### Question 7. Suivi des compétences et évaluations

**Disposition initiale**
- CDC, pratique : trois axes, connaissance du véhicule /5, circulation /8, créneau /7 ; aptitude à partir de 12/20, avec un minimum de 2,5, 4 et 3,5 par axe (RM-011, RM-MON-002).
- CDC, théorie : un module ou un examen blanc est validé à partir de 12/20 (RM-010). Le CDC ne définit pas la validation de l'ensemble de la théorie.
- Besoins : quatre axes, dont le code de la route (§ 4.11).
- Contrat : barème du CDC (`EvaluationInput`).

**Décision validée**

| Axe pratique | Barème retenu | Barème du CDC |
|---|---:|---:|
| Connaissance du véhicule | **6** | 5 |
| Circulation | **8** | 8 |
| Créneau | **6** | 7 |
| **Total** | **20** | 20 |

- Le barème 6 / 8 / 6 remplace celui du CDC. **(D-06)**
- La pratique est validée à partir de 12/20.
- Le moniteur note les trois axes pratiques, jamais la théorie.
- Les quiz sont corrigés automatiquement et validés à partir de 12/20 ou de l'équivalent en pourcentage.
- La théorie est validée quand **tous les modules requis** sont validés **et** qu'un **examen blanc** est réussi avec au moins 12/20.
- L'élève voit **deux indicateurs** : Théorie et Pratique. La partie Pratique ouvre le détail des trois axes. Il n'y a pas quatre indicateurs parallèles.
- L'intitulé exact est « **Connaissance du véhicule** », jamais « Véhicule » pour désigner cette compétence. Les libellés du parc automobile ne changent pas.

**Justification**
Le code de la route est déjà mesuré par les quiz : le moniteur n'a pas à le noter. Les échanges n'expriment pas de motif pour le nouveau barème.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : formulaire de notes, graphiques, espace élève, rapports et données de démonstration.
- *Traitements* : calcul des deux indicateurs et de la validation théorique.
- *Données* : barème et seuils d'évaluation.

**Implications pour le backend**
- Dans `Evaluation` et `EvaluationInput`, porter `vehicleKnowledge` à 6 au plus et `parking` à 6 au plus.
- Calculer `TheoryProgress.theoryValidated` avec les deux conditions. Le contrat distingue déjà `TRAINING` et `MOCK_EXAM` dans `QuizAttempt`, mais `TheoryProgress` ne montre pas l'examen blanc.
- Le CDC demande de versionner les référentiels d'évaluation (RM-003).

**À confirmer** : P-08, P-09.

---

<a id="q8"></a>
### Question 8. Périmètre du module financier

**Disposition initiale**
- CDC : le gérant consulte les encaissements bruts et nets, les échéances à venir et les retards, et ajoute des frais justifiés (EF-GER-007). Le suivi technique, l'entretien et la réparation des véhicules sont exclus (§ 2.1.2). Les **dépenses** de l'auto-école ne sont pas mentionnées.
- Le suivi des dépenses de carburant, de vidange et d'entretien avait été demandé lors de la revue du frontend.
- Existant : module « Finances », avec les indicateurs « Encaissements du mois » et « Impayés ».

**Décision validée**
- Le module suit **uniquement les paiements des élèves et les soldes restant dus**. Ce n'est pas un logiciel de comptabilité générale.
- *Conservé* : inscriptions, paiements reçus, historique, date, montant, mode et statut de paiement, solde par élève.
- *Exclu* : carburant, vidanges, réparations, entretien et toute autre dépense de fonctionnement.
- Le module s'appelle « **Suivi des paiements** » dans tout le frontend.
- L'indicateur « Encaissement du mois » est supprimé, car ambigu.
- « Élèves non soldés » est préféré à « Impayés ».

**Justification**
Drissman n'est pas l'outil de comptabilité de l'auto-école, et les indicateurs doivent être explicites.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : menus, titres, navigation et tableau de bord du gérant.
- *Données* : solde et identité de l'élève associés aux paiements.

**Implications pour le backend**
- Aucune opération de dépense n'est à prévoir.
- `Payment` porte l'inscription mais pas le nom de l'élève. `Receivable` décrit une échéance, pas le solde de l'élève. Le tableau de bord du site ne donne pas le nombre d'élèves non soldés.

**À confirmer** : P-10.

---

<a id="q9"></a>
### Question 9. Gestion du parc automobile

**Disposition initiale**
- CDC : le gérant enregistre les véhicules de son site et déclare leurs indisponibilités (EF-GER-012). Le super-gérant consulte la flotte de tous ses sites (EF-SG-005).
- Besoins : « affectation des véhicules aux différents sites », sans acteur désigné (§ 4.10).
- Contrat : `createVehicle` et `updateVehicle` réservés au gérant ; ni transfert ni désactivation.

**Décision validée (D-09)**

| Action | Super-gérant | Gérant |
|---|---|---|
| Ajouter un véhicule au parc | Oui | Non |
| Affecter un véhicule à un site, le transférer | Oui | Non |
| Désactiver définitivement un véhicule | Oui | Non |
| Consulter le parc de son site | Oui, tous ses sites | Oui, son site |
| Déclarer un véhicule disponible ou indisponible | Non précisé | Oui, son site |

- Une **indisponibilité** est temporaire et opérationnelle. Une **désactivation** est définitive et administrative.
- Lors d'un transfert, le système vérifie les séances déjà programmées pour éviter les conflits.

**Justification**
La gestion administrative du parc est distincte de la disponibilité quotidienne des véhicules.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : gestion de la flotte dans l'espace super-gérant ; retrait de l'ajout et de la modification dans l'espace gérant.
- *Données* : état administratif du véhicule, distinct de ses indisponibilités.

**Implications pour le backend**
- Réserver au super-gérant l'ajout et la gestion administrative.
- Prévoir le transfert, la désactivation, l'état du véhicule et une vue de la flotte par organisation.
- Prévoir la lecture des indisponibilités : on peut les créer et les annuler, mais pas les lister.

**À confirmer** : P-15.

---

<a id="q10"></a>
### Question 10. Cycle de vie d'un partenariat

**Disposition initiale**
- CDC : l'organisation passe d'« Initialisé / En attente de validation » à « Actif », ou est rejetée ; toute décision exige un motif explicite (EF-SG-001, EF-SADM-002).
- La revue du frontend avait proposé un état intermédiaire d'accord de principe.
- Contrat : états `PENDING`, `ACTIVE`, `REJECTED`, `SUSPENDED`, `DEACTIVATED` ; motif obligatoire pour toute décision.

**Décision validée**
- Trois issues seulement : demande en attente, partenariat actif, demande refusée. **Aucun état « accord de principe »** ni autre état nouveau.
- Motif **facultatif** pour une approbation, **obligatoire** pour un refus. **(D-10)**
- Le demandeur ne devient super-gérant qu'après l'activation du partenariat.
- L'auto-école n'apparaît dans la vitrine qu'une fois son partenariat activé.
- L'historique conserve : auto-école et demandeur, date de soumission, décision, date de décision, motif éventuel, identité du super-administrateur.

**Justification**
Le cycle de vie doit rester conforme au cahier des charges, sans état métier supplémentaire. Le motif facultatif est la seule différence.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : décision et historique dans l'espace d'administration ; suivi de la demande par le demandeur.
- *Données* : historique des décisions.

**Implications pour le backend**
- Rendre `OrganizationDecision.reason` facultatif pour `APPROVE` seulement.
- Permettre de lire l'historique : `Organization` ne contient que l'état actuel et la date de création.
- La suspension, la réactivation et la désactivation (EF-SADM-003) n'ont pas été rediscutées : les règles du CDC, motif obligatoire compris, restent en vigueur.

**À confirmer** : P-06.

---

<a id="q11"></a>
### Question 11. Commissions de Drissman

**Disposition initiale**
- CDC : commission calculée à chaque encaissement validé (EF-SADM-007), sur le montant hors taxes encaissé, après remboursements ; nouveau taux non rétroactif, avec une date d'effet future (RM-SADM-002).
- Besoins : commission appliquée « à chaque souscription et non à chaque échéance de paiement » (§ 4.5). **La décision suit les Besoins.**
- Contrat : une `Commission` par paiement, un barème unique, « règle de taxe non définie ».

**Décision validée**
- La commission est liée à **chaque nouvelle souscription**. Elle est calculée **une seule fois**, pas à chaque échéance. **(D-11)**
- Elle porte sur le **montant total de l'offre souscrite**. **(D-12)**
- Elle est due dès la souscription, avec le premier versement de l'élève. Le règlement suit les modalités financières du partenariat.
- Le super-administrateur fixe un **taux général** et peut fixer un **taux particulier** pour une auto-école.
- Le taux et ses conditions font partie du contrat de partenariat accepté par l'auto-école.
- Le taux appliqué est conservé avec chaque souscription ; un changement de taux n'est pas rétroactif.
- Aucun taux arbitraire n'est inventé. Exemple purement illustratif : 300 000 FCFA à 5 % donnent 15 000 FCFA.
- *Suivi* : auto-école, élève et souscription, prix total, taux appliqué, commission, montant réglé, solde, historique des règlements.
- **Fiscalité hors périmètre** : ni calcul de TVA, ni déclaration, ni paiement d'impôt.

**Justification**
Drissman est rémunéré pour les élèves qu'il apporte aux auto-écoles. Les obligations fiscales relèvent de l'entreprise qui exploite la plateforme.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : taux général et particuliers, suivi des commissions et des règlements dans l'espace d'administration.
- *Traitements* : calcul unique ; taux particulier prioritaire sur le taux général.
- *Données* : taux figé sur la souscription ; règlements de commission.

**Implications pour le backend**
- Rattacher `Commission` à l'inscription et non au paiement (`paymentId`).
- Retirer `netOfTaxAmount` de la logique de calcul.
- Permettre un taux par organisation dans `CommissionSchedule`.
- Prévoir les règlements et le solde.
- Revoir `netCollected` dans les tableaux de bord : sa définition dépendait de la commission par encaissement.

**À confirmer** : P-16, P-17, P-18, P-19.

---

<a id="q12"></a>
### Question 12. Fonctionnement sans connexion Internet

**Disposition initiale**
- CDC : consultation en lecture seule du planning, des supports de cours téléchargés et de la grille d'évaluation, avec la date de dernière synchronisation ; observations en « brouillon local signé ». Réservation ferme, validation financière et clôture définitive exigent une synchronisation (RM-014).
- D'autres exigences prévoient une file d'attente pour l'absence de l'élève (EF-ELV-015), un brouillon de clôture (EF-MON-004) et des évaluations en brouillon (EF-MON-007).
- Le « mode de consultation hors-ligne » est un livrable du semestre 2 (§ 6.2.1).

**Décision validée**
- Le hors connexion reste strictement limité aux fonctions explicitement prévues dans les documents.
- *Consultation*, élève et moniteur : planning, coûts et informations tarifaires **(D-13)**, grille d'évaluation, si ces données ont été téléchargées.
- *Saisie*, moniteur : observations pédagogiques en brouillon local, synchronisées au retour du réseau.
- Pour toute autre opération, appliquer uniquement les exigences documentées.
- La mise en œuvre traite la protection des données locales, les brouillons, la synchronisation, les doublons, les conflits et la fiabilité.
- La notion de signature locale n'est pas transformée en règle métier sans clarification.

**Justification**
Ne pas inventer de possibilités hors connexion absentes des documents.

**Conséquences fonctionnelles et techniques**
- *Interfaces* : date de dernière synchronisation, état des brouillons.
- *Données* : stockage local protégé.

**Implications pour le backend**
- Garantir qu'un même envoi répété n'est traité qu'une fois.
- Définir la réponse à donner quand la donnée a changé entre-temps.

**À confirmer** : P-20, P-21.

---

<a id="q13"></a>
### Question 13. Stratégie de développement et évolution du contrat

**Disposition initiale**
- CDC : le semestre 1 livre le MVP, de la vitrine à la planification d'une séance, paiement compris (§ 6.1). Le semestre 2 étend la plateforme : avenants, remboursements, examens, GPS, avis, hors-ligne (§ 6.2).
- Contrat : phases `MVP`, `APRES_MVP` et `SEMESTRE_2`.

**Décision validée**
- **Priorité 1** : finaliser et stabiliser le MVP du semestre 1, suivi des coûts compris.
- **Priorité 2** : développer progressivement le reste du périmètre, sans limite artificielle : suivi pratique, progression, avenants, remboursements, examens, GPS, hors connexion et autres domaines du CDC.
- **Priorité 3** : préparer l'intégration avec le backend. Les fonctions hors MVP peuvent être testées avec le faux backend.
- L'équipe backend peut concentrer ses efforts sur le MVP ; les fonctions hors MVP deviendront opérationnelles au semestre 2.
- Chaque fonction porte un état d'avancement : *interface développée*, *parcours simulé*, *opérationnelle avec le backend* ou *en attente d'intégration*.
- **Évolution du contrat en deux étapes** : d'abord le contrat de travail, avec les décisions et les dépendances ; ensuite le contrat officiel, par révision ou avenant, après validation par les parties concernées. Toute modification laisse une trace.

**Justification**
Une interface terminée n'est pas une fonction opérationnelle. Les deux équipes doivent avancer sans bloquer l'autre ni créer de contrats divergents.

**Conséquences fonctionnelles et techniques**
- *Frontend* : suivi de l'état de chaque fonction ; dépendances backend documentées.
- *Faux backend* : il refuse les opérations interdites et applique les règles validées. Ses données restent identifiables comme fictives.

**Implications pour le backend**
- Examiner la liste du § 5 et dire, pour chaque ligne : accepté, refusé ou à adapter.
- Aucune opération ne sera inventée par le frontend pour faire croire à une intégration réelle.

---

## 4. Permissions issues des décisions

Ce tableau ne contient que les droits fixés par les décisions validées. **« CDC »** signifie que le sujet n'a pas été rediscuté et que le cahier des charges s'applique.

| Action | Super-administrateur | Super-gérant | Gérant | Secrétaire | Moniteur | Élève |
|---|---|---|---|---|---|---|
| Affecter ou retirer le personnel d'un site | CDC | **Oui** | Non | Non | Non | Non |
| Créer un compte du personnel | CDC | **Oui** | Non | Non | Non | Non |
| Créer son propre compte publiquement | Non | Non | Non | Non | Non | **Oui** |
| Consulter le personnel d'un site | CDC | CDC | **Son site** | CDC | CDC | Non |
| Renseigner les disponibilités d'un moniteur | Non | Non | Consulte | Non | **Les siennes** | Non |
| Renseigner les disponibilités d'un élève | Non | Non | Consulte, son site | Non | Le nécessaire à ses séances | **Les siennes** |
| Planifier et réorganiser les séances | Non | CDC | **Oui** | Non | Non | Non |
| Signaler une absence | Non | Non | Non | Non | **La sienne** (demande) | **La sienne** (information) |
| Accepter ou refuser l'absence d'un moniteur | Non | Non | **Oui** | Non | Non | Non |
| Noter la pratique et donner un avis | Non | Non | Non | Non | **Oui** | Non |
| Décider de l'inscription à l'examen | Non | Non | **Oui** | Non | Non | Non |
| Fixer le prix et les frais d'examen d'une offre | Non | CDC | **Oui** | Non | Non | Non |
| Ajouter, affecter, transférer, désactiver un véhicule | Non | **Oui** | Non | Non | Non | Non |
| Déclarer un véhicule indisponible | Non | P-15 | **Son site** | Non | Non | Non |
| Approuver ou refuser un partenariat | **Oui** | Non | Non | Non | Non | Non |
| Fixer les taux et suivre les commissions | **Oui** | Non | Non | Non | Non | Non |

Le constat d'absence d'un élève par le moniteur (EF-MON-005) n'a pas été rediscuté : le CDC s'applique.

---

## 5. Besoins d'évolution du contrat d'API

Liste à examiner par l'équipe backend. Aucune de ces évolutions n'a été appliquée.

| Réf. | Opération ou schéma actuel | Pourquoi il ne convient plus | Évolution nécessaire | Décision |
|---|---|---|---|---|
| C-01 | `createAssignment` | Ouvert au gérant | Réserver au super-gérant ; une affectation active par moniteur | 1 |
| C-02 | `setInstructorAvailability` | Réservé au gérant | Écriture par le moniteur pour lui-même | 1 |
| C-03 | `LessonCreate.meetingPoint` | Toujours obligatoire | Facultatif | 1 |
| C-04 | Aucune opération | Comptes du personnel non prévus | Provisionnement par le super-gérant, à définir avec le Kernel | 2 |
| C-05 | `OfferInput.totalPrice`, `examFeeIncluded` | Total fourni par le client | Total calculé par le serveur ; indicateur sans objet | 3 |
| C-06 | `ExamEligibility.accountCompliant` | Sens non précisé | Vrai seulement si le solde est nul | 3 |
| C-07 | `assignInstructor`, `Enrollment.instructor` | Lien permanent supprimé | Retrait | 4 |
| C-08 | `Lesson`, `LessonCreate` | Type de séance absent | Distinguer séance ordinaire et synthèse | 4 |
| C-09 | `Evaluation` | Auteur absent | Ajouter le moniteur | 4 |
| C-10 | Aucune opération | Liste des élèves d'un moniteur absente | Lecture fondée sur ses séances | 4 |
| C-11 | `decideAbsence`, états de `AbsenceReport` | Le justificatif n'est plus jugé | Retrait | 5 |
| C-12 | `listAbsenceReports`, `downloadJustification` | Ouverts au secrétaire | Retirer le secrétaire | 5 |
| C-13 | `reportAbsence` | Pas de décision sur l'absence du moniteur | Demande du moniteur et décision du gérant | 5 |
| C-14 | `cancelLesson`, `Lesson` | Origine de l'annulation absente | Conserver l'origine : élève ou auto-école | 5 |
| C-15 | Aucune opération | Disponibilités de l'élève absentes | Écriture par l'élève, lecture par le gérant, avertissement à la planification | 6 |
| C-16 | `Evaluation`, `EvaluationInput` | Barème 5 / 8 / 7 | Barème 6 / 8 / 6 ; seuils selon P-08 | 7 |
| C-17 | `TheoryProgress` | Examen blanc non visible | Refléter les deux conditions de validation | 7 |
| C-18 | `Payment`, `Receivable`, `SiteDashboard` | Ni nom sur le paiement, ni solde par élève | Rendre ces données lisibles pour le site | 8 |
| C-19 | `createVehicle`, `updateVehicle` | Réservés au gérant | Réserver au super-gérant | 9 |
| C-20 | `Vehicle` | Ni état, ni transfert, ni désactivation | Ajouter ces notions et la flotte de l'organisation | 9 |
| C-21 | `createVehicleUnavailability` | Indisponibilités non listables | Ajouter leur lecture | 9 |
| C-22 | `OrganizationDecision.reason` | Toujours obligatoire | Facultatif pour `APPROVE` | 10 |
| C-23 | `Organization` | Pas d'historique des décisions | Ajouter sa lecture | 10 |
| C-24 | `Commission` | Liée au paiement et au hors taxes | Lier à la souscription ; prix total, taux appliqué | 11 |
| C-25 | `CommissionSchedule` | Taux unique | Taux général et taux par auto-école | 11 |
| C-26 | Aucune opération | Règlements de commission absents | Règlements, solde et historique | 11 |

---

## 6. Points à confirmer

**Aucune réponse n'a été validée pour ces points.** Ils ne doivent pas être développés sur la base d'une supposition.

### 6.1 Points qui concernent le MVP

| Réf. | Question | Ce que dit le CDC | Qui répond |
|---|---|---|---|
| **P-01** | Le gérant peut-il aussi modifier les disponibilités d'un moniteur ou déclarer un congé ? | Oui, il les enregistre (EF-GER-002) | Responsable fonctionnel |
| **P-02** | Peut-on planifier une séance le dimanche ? Avec blocage ou avertissement ? | Muet | Responsable fonctionnel |
| **P-03** | Le véhicule reste-t-il à choisir lors de la planification ? Il ne figure pas dans la liste des éléments choisis par le gérant, sans être exclu | Oui, il est obligatoire (RM-007, EF-GER-009) | Responsable fonctionnel |
| **P-04** | Quel est le protocole d'authentification du Kernel ? | Délégué au Kernel (RM-015) | Équipes backend et Kernel |
| **P-05** | Le Kernel permet-il au super-gérant de provisionner un compte, et par quel mécanisme sécurisé transmettre l'accès ? | Proscrit la réimplémentation de la gestion des comptes (§ 6.1.1) | Équipes backend et Kernel |
| **P-06** | Comment une auto-école dépose-t-elle sa demande ? Le contrat exige un utilisateur connecté (`createOrganization`), alors que l'inscription publique est réservée aux élèves | Suppose un super-gérant déjà identifié (EF-SG-001) | Responsable fonctionnel, puis backend |
| **P-07** | Qui attribue le matricule, et quelle est sa règle d'unicité ? | Muet | Responsable fonctionnel |
| **P-08** | Un minimum par axe s'applique-t-il avec le barème 6 / 8 / 6 ? La décision ne mentionne que le seuil de 12/20 | Minimum de 2,5 / 4 / 3,5 (RM-011) | Responsable fonctionnel |
| **P-09** | Les notes se saisissent-elles pendant la séance ou après sa clôture ? La décision dit « pendant les séances concernées » | Après la clôture (RM-MON-001) | Responsable fonctionnel |
| **P-10** | Le gérant garde-t-il les montants bruts et nets, et l'ajout de frais supplémentaires ? Ils ne figurent pas dans les fonctions conservées, sans être exclus | Oui (EF-GER-007) | Responsable fonctionnel |
| **P-11** | Si l'élève prévient au moins 24 heures avant, ses heures sont-elles rendues ? | Oui (RM-008, RM-ELV-003) | Responsable fonctionnel |
| **P-12** | S'il prévient plus tard avec un justificatif, ce document a-t-il un effet sur ses heures ? | Oui, si la pièce est validée (RM-008) | Responsable fonctionnel |
| **P-13** | Le moniteur peut-il ouvrir le justificatif de l'élève, qui peut contenir des données médicales, ou voit-il seulement l'absence ? | Muet | Responsable fonctionnel |
| **P-14** | La demande d'absence du moniteur porte-t-elle sur une séance ou sur une période ? | Muet ; le CDC cite congés et maladie (EF-GER-002) | Responsable fonctionnel |
| **P-15** | Que faire si des séances sont prévues sur un véhicule à transférer ou à désactiver ? Le super-gérant peut-il déclarer une indisponibilité ? | Signale les séances touchées par une maintenance (EF-GER-012) | Responsable fonctionnel |

### 6.2 Points qui concernent la suite

| Réf. | Question | Ce que dit le CDC | Qui répond |
|---|---|---|---|
| **P-16** | Que devient la commission après une résiliation, un remboursement ou un avenant modifiant le prix ? | Déduit les remboursements validés (RM-SADM-002) | Responsable fonctionnel |
| **P-17** | La commission est-elle due si l'élève souscrit sans jamais effectuer le premier versement ? | Aucune commission sans encaissement (RM-SADM-002) | Responsable fonctionnel |
| **P-18** | La commission est-elle retenue sur le premier versement ou payée ensuite par l'auto-école ? Qui enregistre le règlement ? | Montants nets après frais et commissions (§ 2.1.2), sans détail | Responsable fonctionnel et prestataire de paiement |
| **P-19** | Quel est le taux réel, et comment l'auto-école accepte-t-elle le taux et les conditions du partenariat ? | Muet | Responsable fonctionnel |
| **P-20** | Les supports de cours téléchargés, la file d'attente d'absence de l'élève et le brouillon de clôture font-ils partie du hors connexion ? Le CDC les prévoit, la décision ne les cite pas | Oui (RM-014, EF-ELV-010, EF-ELV-015, EF-MON-004) | Responsable fonctionnel |
| **P-21** | Que signifie « brouillon signé localement » ? | Terme non défini (RM-014, EF-MON-007) | Responsable fonctionnel |

---

## 7. Règles du cahier des charges confirmées ou non rediscutées

Pour éviter toute mauvaise interprétation, les règles suivantes **restent en vigueur** :

- isolation des données entre organisations et entre sites (RM-001) ;
- journalisation des actions sensibles et conservation des versions (RM-002, RM-003) ;
- conditions figées à la souscription, avenant pour toute modification (RM-004) ;
- heures calculées à partir d'écritures traçables (RM-006) ;
- aucun chevauchement pour un élève, un moniteur ou un véhicule (RM-007) ;
- paiement confirmé par notification serveur, traité une seule fois (RM-009) ;
- droits de formation ouverts après dossier complet et première échéance encaissée (RM-GER-002) ;
- pièces du dossier d'inscription vérifiées par le secrétaire (EF-SEC-002, EF-SEC-003 hors absences) ;
- décision de présentation à l'examen réservée au gérant (RM-012) ;
- consentement et conservation des données GPS (RM-013) ;
- identités gérées par le Kernel, sans mot de passe stocké dans Drissman (RM-015).

---

## 8. Notes techniques antérieures remplacées

[DECISIONS.md](DECISIONS.md) n'a pas été modifié. Lorsqu'il contredit le présent document, il ne s'applique plus. C'est le cas pour :

- la saisie des disponibilités des moniteurs par le gérant ;
- le moniteur référent sur l'inscription ;
- la décision motivée sur un justificatif d'absence ;
- le barème 5 / 8 / 7 ;
- la page « Finances » et ses indicateurs ;
- la commission par paiement et l'hypothèse d'une taxe de 19,25 %.

Le contrat de travail `api/drissman-openapi.maquette.yaml` et le [README](../README.md) décrivent encore l'ancien fonctionnement.

---

## 9. Sources

- Cahier des charges : `Cahier_des_charges_drissman_final.pdf`
- Besoins fonctionnels : `Drissman_Besoins_fonctionnels.pdf`
- Revue du frontend : `rapport de revue du front.docx`
- Contrat officiel : `api/drissman-openapi.yaml`, version 1.0.0-rc.1
- Décisions fonctionnelles sur les 13 questions, validées le 30 décembre 2026

Toute évolution de ce document doit indiquer la date, la décision concernée et la réponse apportée au point P-xx correspondant.
