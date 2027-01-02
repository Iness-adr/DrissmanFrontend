# État des fonctions

Mis à jour à la fin de chaque lot. Dernière mise à jour : lot 5, 2 janvier 2027.

- **Préparée** : l'écran existe, sans parcours complet.
- **Simulée** : le parcours fonctionne avec le faux backend.
- **En attente d'intégration** : simulée, et une réponse ou une livraison du backend ou du Kernel est nécessaire pour aller plus loin.
- **Opérationnelle** : fonctionne avec le vrai backend.

**Aucune fonction n'est opérationnelle** : ni l'adresse du backend, ni le protocole de connexion du Kernel ne sont disponibles.

| Fonction | Profil | État | Reste à faire | Lot |
|---|---|---|---|---|
| Accueil, liste et carte des auto-écoles, fiche | Visiteur | Simulée | | |
| Comparateur, avec les écarts signalés | Visiteur | Simulée | | |
| Connexion | Tous | En attente d'intégration | Protocole du Kernel (P-04) | 6 |
| Création de compte | Élève | Absente | Parcours distinct | 6 |
| Devis, inscription, pièces, motif d'un refus | Élève | Simulée | | |
| Paiement, reçus, référence et date de rapprochement | Élève | En attente d'intégration | Prestataire de paiement | |
| Profil, photo, préférences, état des pièces | Élève | Simulée | | |
| Profil, photo, préférences | Personnel | Simulée | | |
| Notifications | Tous | Simulée | | |
| Planning à venir et passé | Élève | Simulée | | |
| Absence : signalement, justificatif, heures retenues et rendues | Élève | Simulée | | |
| Plages habituelles, indicatives | Élève | Simulée | | |
| Compétences pratiques | Élève | Simulée | Détail par séance | 9 |
| Étape « Prêt pour l'examen » | Élève | Préparée | Conditions détaillées | 11 |
| Planning, déroulement d'une séance, notes | Moniteur | Simulée | Rectification d'une note | 9 |
| Mes élèves (de toutes ses séances), affectation et permis enseignés | Moniteur | Simulée | | |
| Plages habituelles, demande d'absence sur une période, justificatif, suivi de la réponse | Moniteur | Simulée | Retirer ou corriger une demande envoyée : non demandé | |
| Dossiers et pièces : ancienneté, en attente ou en cours d'examen, pièces expirées | Secrétaire | Simulée | | |
| Offres : total calculé, pièces demandées, nouvelle version | Gérant | Simulée | Nommer une « autre pièce » (question au backend) | |
| Validation ou refus motivé d'une inscription | Gérant | Simulée | | |
| Remboursement ouvert par un refus : demande et suivi | Gérant, élève | Préparée | Décision et versement (N-09) | 10 |
| Planification, replanification et annulation : avertissements, origine de l'annulation | Gérant | Simulée | | |
| Absences des moniteurs : décision, séances à réorganiser, déclaration exceptionnelle, historique | Gérant | Simulée | | |
| Absences des élèves : motif, justificatif, geste de restitution, créneau libéré | Gérant | Simulée | | |
| Suivi des paiements : soldes, historique, échéances | Gérant | Simulée | Brut et net (P-10) | 4 |
| Véhicules : occupation, indisponibilités déclarées, listées et annulées | Gérant | Simulée | | |
| Personnel du site et plages des moniteurs, en consultation | Gérant | Simulée | | |
| Fiche du site : adresse, contacts, horaires | Gérant | Simulée | | |
| Disponibilités des moniteurs | Super-gérant | Absente | Accès non arbitré | |
| Tableau de bord, sites, fiche détaillée d'un site | Super-gérant | Simulée | | |
| Personnel de tout le réseau, affectation et révocation | Super-gérant | Simulée | Choix d'un compte sans saisir son identifiant | 6 |
| Flotte du réseau, ajout et modification d'un véhicule | Super-gérant | Simulée | | |
| Transfert et désactivation d'un véhicule | Super-gérant | Absente | Réponse à P-15 | 3 |
| Demandes d'auto-école | Administrateur | Simulée | Historique, motif facultatif | 6 |
| Liste de base des pièces par permis | Administrateur | Simulée | | |
| Commissions | Administrateur | Simulée, **ancienne règle** | Nouvelle règle | 7 |
| Modération des avis, rôles de plateforme | Administrateur | Simulée | | 14 |
| Cours et quiz | Élève, secrétaire, moniteur | Absente | Tout le lot | 8 |
| Avenants, résiliation, remboursements, factures | Élève, gérant | Absente | Tout le lot | 10 |
| Sessions, résultats d'examen, dépôt d'avis | Tous | Absente | Tout le lot | 11 |
| Géolocalisation et itinéraires | Moniteur, gérant, super-gérant | Absente | Tout le lot | 12 |
| Fonctionnement hors connexion | Élève, moniteur | Absente | Tout le lot | 13 |
