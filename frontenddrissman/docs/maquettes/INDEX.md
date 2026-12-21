# Index des maquettes (docs/maquettes/INDEX.md)

Les dix images sont des planches qui regroupent plusieurs écrans ; beaucoup sont des variantes les unes des autres. Ce sont des images, pas un fichier Figma : les textes sont parfois déformés et les mesures ne sont pas exactes. **S'en servir pour la structure et la disposition des écrans, pas pour les libellés ni les valeurs** (prendre ceux-ci dans le contrat d'API). Voir `CLAUDE.md` section 1 et 7.

## Où regarder selon l'écran

| Écran | Images les plus lisibles |
|---|---|
| Accueil / recherche avec filtres et carte | 05, 10, 04 |
| Catalogue des auto-écoles (grille, liste, pagination) | 04, 08, 05 |
| Fiche d'une auto-école | 04, 05, 10 |
| Offres d'une auto-école, détail d'une offre | 04, 10, 05 |
| Comparateur d'offres | 05, 07, 06 |
| Connexion, création de compte | 02, 09, 06 |
| Tunnel de souscription (offre, compte, devis, CGV, pièces, soumission) | 03, 08, 09 |
| Paiement (Mobile Money, carte) | 02, 06 |
| Inscription d'une auto-école et suivi de la demande | 03, 08, 09 |
| Dashboard élève et suivi de formation | 03, 09, 02 |
| Dashboard moniteur (planning, saisie de notes) | 03, 08, 09 |
| Dashboard secrétaire (dossiers) | 03, 08, 07 |
| Dashboard gérant | 03, 08, 07 |
| Dashboard super-gérant | 03, 08, 07 |
| Dashboard super-administrateur | 02, 08, 07 |
| Notifications, profil | 03, 09, 02 |
| FAQ, contact | 03, 08, 09 |

## Contenu de chaque image

| Fichier | Contenu |
|---|---|
| 01-planche-complete-a.png | Vitrine (filtres, carte, fiche, offres, comparateur, souscription) + six dashboards + FAQ, contact, profil, notifications |
| 02-ecrans-connexion-dashboards.png | Connexion, souscription, inscription d'une auto-école, six dashboards, paiement, notifications, profil, FAQ, contact |
| 03-tunnel-et-espaces.png | Tunnel de souscription, inscription d'une auto-école, suivi de formation de l'élève, planning moniteur, dossiers du secrétaire, gestion du gérant, tableau consolidé du super-gérant, FAQ et contact, profil et notifications |
| 04-recherche-carte-fiche-offres.png | Recherche sur carte, détail d'une auto-école, catalogue, offres d'une auto-école |
| 05-accueil-marketplace.png | Accueil de la marketplace, recherche avec carte, fiche, détail d'offre et comparateur |
| 06-planche-complete-b.png | Création de compte, dashboards élève, auto-école et admin, souscription, paiement sécurisé, catalogue, fiche, comparateur, contact |
| 07-planche-complete-c.png | Catalogue, fiche, comparateur, tunnel, inscription d'une auto-école, espace élève, dashboards moniteur, secrétaire, gérant, super-gérant, admin, FAQ, profil |
| 08-planche-complete-d.png | Catalogue avec filtres, tunnel, inscription d'une auto-école, confirmation de demande, six dashboards, FAQ, contact |
| 09-connexion-suivi-notifications.png | Connexion et inscription, tunnel, suivi de formation, FAQ et contact, dashboards, inscription d'une auto-école, notifications, profil |
| 10-accueil-fiche-offres.png | Accueil de recherche avec carte, fiche d'une auto-école, marketplace, offres de conduite |

(Les numéros du premier tableau renvoient à ces fichiers.)

## Éléments des maquettes sans équivalent dans le contrat

Depuis le mode maquette (21/12/2026, `CLAUDE.md` §1bis), ces éléments sont à construire avec le contrat de travail. Contexte (voir `CLAUDE.md` section 7 et `docs/DECISIONS.md`) : forfaits d'auto-école Essentiel/Pro/Réseau, filtres prix/note/frais d'examen/paiement échelonné/ouvert/vérifié, onglet « Offres » global, favoris, bouton « Contacter », formulaire de contact, connexion Google/Facebook, onglets Équipe/Véhicules/FAQ de la fiche, répartition des avis par étoiles, compteur d'utilisateurs de l'admin, statistiques du moniteur.
