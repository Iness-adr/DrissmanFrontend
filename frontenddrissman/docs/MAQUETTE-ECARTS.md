# Écarts entre les maquettes et l'interface

État au 21/12/2026. Règle : la maquette a toujours raison. « Contrat » désigne le contrat **officiel**.
Numéros : images de `docs/maquettes/`. « Ajouter » signifie : contrat de travail, simulation, puis écran.

## Contradictions à arbitrer (vitrine)

Chaque écran existe en plusieurs variantes qui diffèrent. **Proposition** : la variante de référence décide de la mise en page et de la forme des composants ; un élément présent seulement dans une autre variante est ajouté s'il ne la contredit pas.

| Écran | Référence proposée | Ce qui se contredit |
|---|---|---|
| Recherche avec carte (accueil) | 05 | Boutons de carte : « Voir détails » et « Contacter » (05, 04), « Voir détails » et cœur (01), aucun (10). Filtres à interrupteurs (05, 04, 01) ou cases à cocher (10). Prix en liste (05) ou curseur (10). « Appliquer les filtres » présent (01) ou non (05). |
| Catalogue | 05 | Titre « Notre marketplace… » (05) ou « Découvrez notre marketplace » (10). Carte avec logo et « Voir la fiche » (05), « Voir détails » (01), sans bouton (04). |
| Fiche auto-école | 10 | Galerie en mosaïque (10, 01), en vignettes (05) ou bandeau seul (04, 07). Onglet « Sites » (05, 10) ou « Agences » (01). Blocs de « À propos » différents. |
| Offres d'une auto-école | 04 | 04 : « Classique, Premium, Confort », photos, « Comparer » et « Souscrire ». 10 : « Essentiel, Confort, Premium », onglets par permis, encart « Pourquoi choisir Drissman ? ». |
| Détail d'offre et comparateur | 05 | 05 : les deux sur le même écran, « Sélectionner ». 07 : « Comparer », encart « Bon à savoir ». 01 : deux écrans, « Sélectionné », « Prestations exclues ». |

**Non lisible ou non défini** : le contenu du menu « Pour les auto-écoles » (jamais ouvert) ; la ligne floue sous le quartier dans les cartes de 04 et 10.

## En-tête commun de la vitrine

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Logo DRISSMAN bicolore | texte une couleur | — | Refaire |
| Menu « Rechercher », « Auto-écoles », « Offres », « Pour les auto-écoles ▾ » | non | — | Construire |
| Icône de recherche | non | — | Construire |
| Cloche avec pastille, avatar (connecté) | non sur la vitrine | oui (notifications, profil) | Construire |
| « Se connecter » (visiteur) | oui | — | Garder : les maquettes montrent un utilisateur connecté |

## Recherche avec carte (accueil) – 05, 10, 04, 01

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Bandeau avec image, titre, sous-titre, pastille volant | titre et texte seuls | — | Construire, image neutre |
| Colonne « Filtres » à gauche | formulaire en haut | — | Refaire la mise en page |
| Ville, Quartier en listes déroulantes | champs libres | filtre oui, liste des valeurs non | Ajouter la liste des villes et quartiers |
| Rayon en curseur 0–20 km | liste | oui (`radiusMeters`) | Curseur |
| Catégorie en cases (B, A, C, Autres) | liste à choix unique | un seul choix | Ajouter le choix multiple |
| Fourchette de prix | non | non | Ajouter |
| Note minimale (étoiles et liste) | non | non | Ajouter |
| Frais d'examen inclus, paiement échelonné | non | non | Ajouter |
| Ouvert maintenant | non | non (horaires sur la fiche seulement) | Ajouter |
| Établissement vérifié (filtre) | non | champ oui, filtre non | Ajouter |
| Réinitialiser | lien « Effacer » si aucun résultat | — | Construire |
| Nombre de résultats | oui | oui | Déplacer |
| « Trier par : Pertinence » | non | paramètre `sort` sans valeurs définies | Ajouter les valeurs de tri |
| Carte de résultat : photo | non | non | Ajouter `photoUrl`, image neutre |
| Badge « Vérifiée » sur la photo | badge texte | oui | Refaire |
| Note et nombre d'avis, quartier, distance | oui | oui | Disposer comme la maquette |
| « À partir de … FCFA » | non | non | Ajouter le prix d'appel |
| « Voir détails » | carte cliquable | — | Construire |
| « Contacter » | non | non | Ajouter (message à l'auto-école) |
| Favori (marque-page ou cœur) | non | non | Ajouter les favoris |
| Carte : repères, repère actif orange, bulle « Voir la fiche », zoom, regroupements, calques | non (pas de carte) | position des sites sur la fiche seulement | Construire ; position dans la liste à ajouter |

## Catalogue des auto-écoles – 05, 10, 04, 01, 08, 07

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Bandeau « Notre marketplace d'auto-écoles au Cameroun » | non | — | Construire, image neutre |
| Onglets « Auto-écoles (28) » et « Offres (120) » | non | pas de liste globale d'offres | Ajouter `GET /public/offers` |
| Bascule « Grille / Liste » | liens texte | — | Refaire en boutons à icônes |
| Recherche « une auto-école… » (01, 08) | non | pas de recherche par nom | Ajouter |
| Filtres : ville, quartier, note, vérifié, paiement échelonné, « Appliquer », « Réinitialiser » | ville, quartier, permis, rayon | partiel | Ajouter comme ci-dessus |
| Carte en grille : photo, logo rond, nom, note, lieu, prix, « Voir la fiche » | nom, lieu, badges | logo et photo absents | Ajouter `logoUrl` |
| Pastilles de catégories sur la carte (10) | texte | oui | Refaire |
| Pagination numérotée avec « … » | précédent / suivant | oui | Refaire |

## Fiche d'une auto-école – 10, 05, 04, 01, 07

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Fil d'Ariane (01) | non | — | Construire |
| Bandeau, mosaïque de photos, « +3 » | non | non | Ajouter la galerie, images neutres |
| Encart logo, nom, coche, note, lieu, distance | nom et badges | logo et distance absents | Ajouter |
| « Voir les offres », « S'inscrire » | non | — | Construire |
| Onglets À propos, Offres, Sites, Horaires et contacts, Équipe, Véhicules, Avis (n), FAQ | sections empilées | équipe, véhicules, FAQ absents | Ajouter les trois |
| Texte « À propos » | non | non | Ajouter `description` |
| Années d'expérience, moniteurs qualifiés, taux de réussite | non | non | Ajouter les chiffres clés |
| « Nos offres par catégorie » (icône, prix, « Voir l'offre ») | cartes d'offres | oui (offres du site) | Refaire |
| « Nos agences » avec mini-carte et « Voir sur la carte » | liste de liens | agences oui, position non | Construire |
| Note sur 5, étoiles, répartition par étoile, « Voir tous les avis » | note et nombre | avis oui, répartition non | Ajouter la répartition |
| Citation d'un avis (01) | non | oui (`reviews`) | Construire |
| Horaires et contacts | oui | oui | Placer dans l'onglet |

## Offres d'une auto-école – 04, 10

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Écran dédié avec bandeau « Nos offres de formation » | dans la fiche | — | Construire |
| Encart auto-école et « Voir la fiche » | non | oui | Construire |
| Onglets Permis B, A, C (10) | non | oui (`licenceCategory`) | Construire |
| Carte d'offre : photo, badge « Populaire », prix, code, conduite, examen, validité | prix et heures | photo, populaire, validité absents | Ajouter |
| « Comparer », « Souscrire » | « Comparer » ; souscription sur le détail | oui | Ajouter « Souscrire » |
| Encart « Pourquoi choisir Drissman ? » et « Découvrir la plateforme » (10) | non | — | Construire |

## Détail d'une offre – 05, 07, 01

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| « Retour aux offres » | « Retour à l'auto-école » | — | Reprendre |
| Photo, titre, description courte, prix en évidence | titre et prix | photo et description absentes | Ajouter |
| Pastilles heures, frais d'examen, validité | texte | validité de formation absente | Ajouter |
| Colonnes « Prestations incluses », « À prévoir », « Conditions » | sections empilées | oui | Refaire |
| Âge minimum, politique d'annulation | oui | oui | Disposer comme la maquette |
| « Prestations exclues » (01) | oui | oui | Disposer |
| « Souscrire cette offre » pleine largeur | oui | oui | Refaire |

## Comparateur – 05, 07, 01

| Élément | Interface | Contrat | Action |
|---|---|---|---|
| Titre avec icône balance, à côté du détail (05) | page tableau | — | Refaire |
| Trois colonnes en cartes : nom, grand prix, coches | tableau de critères | oui | Refaire |
| Badge « Populaire », colonne mise en avant | non | non | Ajouter |
| « Sélectionner » | « Retirer » | — | Construire |
| Encart « Bon à savoir » (07) | non | — | Construire |

## Autres écrans de l'INDEX

Inventaire détaillé au début de leur lot. Aucun n'a encore été comparé élément par élément.

| Écran | Images | État actuel |
|---|---|---|
| Connexion, création de compte | 02, 09, 06 | connexion déléguée au Kernel, aucun formulaire |
| Tunnel de souscription, paiement | 03, 08, 09, 02, 06 | construit sans les maquettes à la lettre |
| Inscription d'une auto-école et suivi | 03, 08, 09 | non construit |
| Élève, moniteur, secrétaire, gérant | 03, 08, 07, 09, 02 | moniteur non construit ; les autres sans graphiques ni indicateurs |
| Super-gérant, super-administrateur | 02, 08, 07 | non construits |
| Notifications, profil, FAQ, contact | 03, 09, 02, 08 | construits, dispositions différentes (thèmes FAQ, formulaire de contact) |

## Différences restantes après reconstruction

### Recherche, fiche, offres, détail et comparateur (10 et 05) – reconstruits

Captures : `captures/vitrine-{sites,site,offres,offre,comparateur,accueil-offres}-{bureau,mobile}.png`. Les tableaux d'écarts plus haut décrivent l'état **avant** reconstruction.

| Écran | Différence restante | Raison |
|---|---|---|
| Tous | Photos de Wikimedia Commons : façades sans le nom de l'auto-école, voitures photographiées hors du Cameroun (plaques étrangères), volant d'une voiture ancienne | Images d'illustration, à remplacer par les photos des établissements |
| Tous | Aucun portrait de personne | Pas de portrait d'une personne réelle |
| Recherche | Vraie carte OpenStreetMap au lieu du dessin ; pas de regroupement des repères | Regroupement à ajouter quand les volumes réels seront connus |
| Recherche | Curseur de rayon : demande la position au premier usage ; note minimale sans valeur par défaut | Le rayon n'a de sens qu'autour d'une position |
| Fiche | Chaque rubrique s'ouvre par l'adresse (`?onglet=`) ; « Sites » reprend le bloc « Nos agences » | Pages partageables, sans JavaScript |
| Offres | Chaque carte a une photo et un bouton « Comparer » (maquette 04), en plus du contenu de la maquette 10 | Demande du 21/12/2026 : des images sur les offres |
| Prix | En bleu et non en orange | Charte : pas de texte orange sur blanc |
| Comparateur | Tableau complet des critères sous les trois colonnes | Toutes les conditions restent comparables |
| Favoris, « Contacter » | Non construits | Absents de la maquette 10, retenue ; présents sur 05 et 01 |

### Accueil « marketplace » (05, en haut à droite) – reconstruit

Captures : `captures/vitrine-accueil-bureau.png` et `captures/vitrine-accueil-mobile.png`.

| Différence | Raison |
|---|---|
| Photos réelles de Yaoundé (Wikimedia Commons) au lieu des images de la maquette ; les façades ne portent pas le nom des auto-écoles | Les images de la maquette sont générées et ne peuvent pas être réutilisées. Attribution sur `/credits` |
| Avatar : silhouette neutre au lieu d'un portrait | Aucun portrait d'une personne réelle |
| Point orange sur la cloche seulement s'il reste des notifications non lues | Le point signale un fait |
| La seconde rangée de cartes a aussi le prix et « Voir la fiche » | La maquette est coupée à cet endroit ; les six cartes sont identiques |
| « Rechercher » est souligné sur l'accueil | La page courante doit être repérable |
| Volant du logo d'auto-école redessiné ; icône « Liste » de Lucide | Icônes linéaires de la charte |
| Pied de page (FAQ, Contact, Crédits) sous la page | Ces pages doivent rester accessibles |
| Menu « Pour les auto-écoles » : « Nous contacter », « Se connecter » | Son contenu n'apparaît sur aucune maquette : à confirmer |
| Sur mobile, les filtres précèdent les résultats | Aucune maquette mobile de cet écran |
