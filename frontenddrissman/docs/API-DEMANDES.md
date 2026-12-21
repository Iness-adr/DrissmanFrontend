# Demandes à l'équipe backend (mode maquette)

Écart entre le contrat officiel `api/drissman-openapi.yaml` (1.0.0-rc.1) et le contrat de travail `api/drissman-openapi.maquette.yaml`. Mis à jour à chaque ajout.

## Ajouts au contrat de travail

Aucun à ce jour : les deux contrats sont identiques.

| Écran | Opération ou champ | Justification | Priorité (MVP / souhaitable / plus tard) |
|---|---|---|---|

## Libellés écrits faute de libellé au contrat

Aucun à ce jour.

## Différence entre les deux contrats

Commande (depuis la racine du projet) :

```sh
diff -u docs/api/drissman-openapi.yaml docs/api/drissman-openapi.maquette.yaml
```

Résultat au 21/12/2026 : aucune différence.

## Règles pour un ajout

- Commentaire `# AJOUT MAQUETTE : <écran> – <raison>` et propriété `x-maquette-added: true` (pour une valeur d'énumération ajoutée, la propriété se pose sur le schéma qui la porte).
- Une opération ajoutée porte aussi `x-phase`, sinon elle n'est pas simulée dans les tests.
- Puis `npm run generate:api`, simulation dans le faux Kernel, et une ligne dans le tableau ci-dessus.
