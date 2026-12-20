# Appeler le contrat
1. Importer depuis `@/shared/api` uniquement : une fonction par `operationId` (`createPayment`, `getSite`…), avec ses types ; en-tête du fichier appelant : `// createPayment – ELV-008`.
2. `const { data } = await getSite({ path: { siteId }, signal })` ; le navigateur passe par `/api/bff` (relais à créer au prompt 5), le serveur appelle `DRISSMAN_API_URL`.
3. Toute erreur est une `ApiError` : afficher `message`, `fieldErrors` sous les champs, `alternatives` pour un conflit de planning.
4. Listes : `query: pageQuery({ page, size, sort })` (`page` dès 0) ; ne jamais filtrer côté navigateur.
5. Opération avec `Idempotency-Key` : `const intent = createIdempotencyIntent()`, `headers: idempotencyHeaders(intent)` ; `intent.renew()` pour une nouvelle tentative volontaire.
6. Modification versionnée : `const { data, etag } = await withEtag(getSite(…))`, puis `headers: ifMatchHeaders(etag)` ; si `kind === "stale"`, relire et proposer de refaire.
7. Affichage : `formatMoney(montant.amount)`, `formatSlot(créneau)` (heure de Douala), `formatDuration(minutes)` depuis `@/shared/lib`.
8. Tests : `server.use(...mockHandlers)` (`tests/mocks/contract.ts`) et `problem(status, …)` pour les erreurs.
9. Contrat modifié : `npm run generate:api`, ne jamais éditer `generated/` ; `npm run check:generated` le vérifie.
