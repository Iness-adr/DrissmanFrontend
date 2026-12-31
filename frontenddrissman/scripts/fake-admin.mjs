// Faux backend du super-gérant et du super-administrateur (développement et tests seulement). Données fictives.
import { randomUUID } from "node:crypto";
import { doualaDay, organizationFigures, platformFigures, today } from "./fake-finance.mjs";
import { tell } from "./fake-notifications.mjs";
import { DOCUMENT_TYPES, managedSite } from "./fake-seed.mjs";

const daysAgo = days => new Date(Date.now() - days * 86_400_000).toISOString();
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

/** Décisions possibles : état de départ → état d'arrivée. */
const DECISIONS = {
  APPROVE: [["PENDING"], "ACTIVE"], REJECT: [["PENDING"], "REJECTED"], SUSPEND: [["ACTIVE"], "SUSPENDED"],
  REACTIVATE: [["SUSPENDED"], "ACTIVE"], DEACTIVATE: [["ACTIVE", "SUSPENDED"], "DEACTIVATED"]
};

export function createAdminBackend() {
  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, { world: state }, send, response) {
    const [root, a, b, c] = url.pathname.replace(/^\/api\/v1\//, "").split("/");
    const get = request.method === "GET";
    const reply = (status, body) => (send(response, status, body), true);
    const missing = () => (send(response, 404, { title: "Introuvable", status: 404, code: "NOT_FOUND" }, "application/problem+json"), true);
    const problem = (status, code) => (send(response, status, { title: code, status, code }, "application/problem+json"), true);
    const period = { from: url.searchParams.get("from"), to: url.searchParams.get("to") };
    const page = items => {
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      return reply(200, { items: items.slice(number * size, (number + 1) * size), page: number, size, totalItems: items.length });
    };
    const body = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return JSON.parse(Buffer.concat(chunks).toString() || "{}");
    };

    if (root === "organizations" && ["sites", "dashboard"].includes(b)) {
      const sites = state.sites.filter(site => site.organizationId === a);
      if (b === "sites") {
        if (get) return page(sites.map(managedSite));
        const organization = state.organizations.find(item => item.id === a);
        const site = { openingHours: [], ...(await body()), id: randomUUID(), organizationId: a, organizationName: organization?.tradeName, verified: false, status: "ACTIVE", version: 1 };
        state.sites.push(site);
        return reply(201, managedSite(site));
      }
      return reply(200, organizationFigures(state, a, period));
    }

    if (root === "organizations" && b === "vehicles") {
      const siteIds = state.sites.filter(site => site.organizationId === a).map(site => site.id);
      return page(state.vehicles.filter(item => siteIds.includes(item.siteId)));
    }

    const everyOrganization = state.organizations.map(item => ({ ...item, owner: undefined }));
    if (root === "organizations" && a && !b) {
      const found = everyOrganization.find(item => item.id === a);
      return found ? reply(200, found) : missing();
    }
    if (root === "organizations" && b === "documents") return reply(200, state.organizationDocuments.get(a) ?? []);
    if (root === "organization-documents") {
      if (![...state.organizationDocuments.values()].flat().some(item => item.id === a)) return missing();
      // Le contenu déposé n'est pas conservé : un PDF d'exemple le remplace.
      response.writeHead(200, { "content-type": "application/pdf" }).end(PDF);
      return true;
    }
    if (root !== "admin") return false;
    if (a === "dashboard") return reply(200, platformFigures(state, period));
    if (a === "organizations" && !b) return page(everyOrganization.filter(item => !url.searchParams.get("status") || item.status === url.searchParams.get("status")));
    if (a === "organizations" && c === "decisions") {
      const found = state.organizations.find(item => item.id === b);
      if (!found) return missing();
      const { decision, reason } = await body();
      const [from, to] = DECISIONS[decision] ?? [[]];
      if (!from.includes(found.status)) return problem(409, "INVALID_STATUS_TRANSITION");
      found.status = to;
      // Le demandeur devient super-gérant après approbation (contrat, createOrganization).
      if (decision === "APPROVE" && found.owner) state.roles.unshift({ id: randomUUID(), userId: found.owner, role: "SUPER_GERANT", organizationId: found.id, grantedAt: daysAgo(0) });
      tell.applicationDecided(state, found, decision, reason);
      return reply(200, { ...found, owner: undefined });
    }
    if (a === "reviews" && !b) return page(state.reviews.filter(item => !url.searchParams.get("status") || item.status === url.searchParams.get("status")));
    if (a === "reviews" && c === "moderation-decisions") {
      const found = state.reviews.find(item => item.id === b);
      if (!found) return missing();
      found.status = (await body()).decision === "HIDE" ? "HIDDEN" : "PUBLISHED";
      return reply(200, found);
    }
    if (a === "role-assignments" && !b) {
      if (get) return page(state.roles);
      const input = await body();
      const item = { id: randomUUID(), userId: input.userId, role: input.role, organizationId: input.organizationId, grantedAt: daysAgo(0) };
      state.roles.unshift(item);
      return reply(201, item);
    }
    if (a === "role-assignments" && c === "revocation") {
      const item = state.roles.find(entry => entry.id === b);
      if (!item) return missing();
      item.revokedAt = daysAgo(0);
      response.writeHead(204).end();
      return true;
    }
    if (a === "licence-categories" && c === "document-requirements") {
      const { documents = [], effectiveFrom } = await body();
      // Une liste vaut dès aujourd'hui ou plus tard : elle ne change pas les dossiers déjà ouverts (RM-003).
      if (documents.length === 0 || !documents.every(type => DOCUMENT_TYPES.includes(type)) || !(Date.parse(effectiveFrom) > 0) || doualaDay(effectiveFrom) < today()) return problem(400, "VALIDATION_FAILED");
      const item = { licenceCategory: b, documents: DOCUMENT_TYPES.filter(type => documents.includes(type)), versionNumber: state.documentRequirements.filter(entry => entry.licenceCategory === b).length + 1, effectiveFrom };
      state.documentRequirements.push(item);
      return reply(201, item);
    }
    if (a === "commission-schedules") {
      if (get) return page(state.schedules);
      const input = await body();
      // Un barème ne vaut que pour l'avenir : il ne touche pas les encaissements passés (RM-SADM-002).
      if (!(Date.parse(input.effectiveFrom) > Date.now())) return problem(400, "VALIDATION_FAILED");
      const item = { ...input, id: randomUUID(), versionNumber: state.schedules.length + 1, createdAt: daysAgo(0) };
      state.schedules.unshift(item);
      return reply(201, item);
    }
    if (a === "commissions") return page([...state.commissions].sort((x, y) => y.calculatedAt.localeCompare(x.calculatedAt)));
    return false;
  }

  return { handle };
}
