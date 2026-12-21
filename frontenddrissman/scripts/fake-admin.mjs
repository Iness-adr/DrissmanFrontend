// Faux backend du super-gérant et du super-administrateur (développement et tests seulement). Données fictives.
import { randomUUID } from "node:crypto";

const money = amount => ({ amount, currency: "XAF" });
const daysAgo = days => new Date(Date.now() - days * 86_400_000).toISOString();
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

export function createAdminBackend({ organizationId, sites, applications = [] }) {
  const states = new Map();
  function stateOf(token) {
    if (states.has(token)) return states.get(token);
    const organization = (name, status, days, id = randomUUID()) => ({ id, legalName: `${name} SARL`, tradeName: name, approvalNumber: `AGR-${days}-FICTIF`, address: { line: "Rue fictive", city: days % 2 ? "Douala" : "Yaoundé" }, phone: "+237600000000", email: "contact@example.org", status, createdAt: daysAgo(days) });
    const state = {
      sites: [...sites.map(site => ({ ...site, address: { line: "Rue fictive", city: "Douala" } })), { ...sites[0], id: randomUUID(), name: "Site Bastos", address: { line: "Rue fictive", city: "Yaoundé" } }],
      staff: [],
      organizations: [organization("Auto-école Prestige", "PENDING", 1), organization("Auto-école Vision", "PENDING", 2), organization("Auto-école Réseau", "ACTIVE", 40, organizationId), organization("Auto-école Ancienne", "SUSPENDED", 90)],
      reviews: [{ id: randomUUID(), siteId: sites[0].id, rating: 1, comment: "Commentaire fictif signalé.", status: "REPORTED", reportReasons: ["Propos injurieux"], createdAt: daysAgo(3) }],
      roles: [{ id: randomUUID(), userId: "11111111-0000-4000-8000-000000000001", role: "SUPER_GERANT", organizationId, grantedAt: daysAgo(30) }],
      schedules: [{ id: randomUUID(), versionNumber: 1, ratePercent: 5, effectiveFrom: daysAgo(100), createdAt: daysAgo(100) }],
      commissions: [{ paymentId: randomUUID(), organizationId, grossAmount: money(100000), netOfTaxAmount: money(83857), commission: money(4193), organizationNet: money(95807), calculatedAt: daysAgo(2) }]
    };
    state.staff.push({ id: randomUUID(), siteId: state.sites[0].id, user: { id: randomUUID(), displayName: "Gérant Fictif" }, role: "GERANT", startedAt: daysAgo(200) });
    states.set(token, state);
    return state;
  }

  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, token, persona, send, response) {
    const state = stateOf(token);
    const [root, a, b, c] = url.pathname.replace(/^\/api\/v1\//, "").split("/");
    const get = request.method === "GET";
    const reply = (status, body) => (send(response, status, body), true);
    const missing = () => (send(response, 404, { title: "Introuvable", status: 404, code: "NOT_FOUND" }, "application/problem+json"), true);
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

    if (persona === "super-gerant") {
      if (root === "organizations" && b === "sites") {
        if (get) return page(state.sites);
        const site = { id: randomUUID(), organizationId: a, openingHours: [], status: "ACTIVE", version: 1, ...(await body()) };
        state.sites.push(site);
        return reply(201, site);
      }
      if (root === "organizations" && b === "dashboard") {
        const range = { from: url.searchParams.get("from"), to: url.searchParams.get("to") };
        const figures = state.sites.map((site, index) => ({ siteId: site.id, ...range, activeEnrollments: [42, 38, 20][index] ?? 0, pendingFiles: 2, lessonsPlanned: 10, lessonsCompleted: 8, grossCollected: money(500000), netCollected: money(475000), overdueAmount: money(0) }));
        return reply(200, { organizationId: a, ...range, activeStudents: figures.reduce((sum, item) => sum + item.activeEnrollments, 0), examPassRatePercent: 78, grossCollected: money(1500000), netCollected: money(1425000), overdueAmount: money(60000), sites: figures });
      }
      if (root === "sites" && b === "assignments") {
        if (get) return page(state.staff.filter(item => item.siteId === a && !item.revokedAt));
        const input = await body();
        const item = { id: randomUUID(), siteId: a, user: { id: input.userId, displayName: "Nouveau membre" }, role: input.role, licenceCategories: input.licenceCategories, startedAt: daysAgo(0) };
        state.staff.push(item);
        return reply(201, item);
      }
      if (root === "assignments" && b === "revocation") {
        const item = state.staff.find(entry => entry.id === a);
        if (!item) return missing();
        item.revokedAt = daysAgo(0);
        response.writeHead(204).end();
        return true;
      }
      return false;
    }

    const everyOrganization = [...state.organizations, ...applications];
    if (root === "organizations" && a && !b) {
      const found = everyOrganization.find(item => item.id === a);
      return found ? reply(200, found) : missing();
    }
    if (root === "organizations" && b === "documents") return reply(200, [{ id: a, label: "Agrément ministériel", fileName: "agrement.pdf", uploadedAt: daysAgo(1) }]);
    if (root === "organization-documents") {
      response.writeHead(200, { "content-type": "application/pdf" }).end(PDF);
      return true;
    }
    if (root !== "admin") return false;
    if (a === "dashboard") return reply(200, { from: url.searchParams.get("from"), to: url.searchParams.get("to"), activeOrganizations: state.organizations.filter(item => item.status === "ACTIVE").length, activeEnrollments: 100, transactionCount: 12, transactionVolume: money(1500000), commissions: money(75000), openDisputes: 0 });
    if (a === "organizations" && !b) return page(everyOrganization.filter(item => !url.searchParams.get("status") || item.status === url.searchParams.get("status")));
    if (a === "organizations" && c === "decisions") {
      const found = everyOrganization.find(item => item.id === b);
      if (!found) return missing();
      found.status = { APPROVE: "ACTIVE", REJECT: "REJECTED", SUSPEND: "SUSPENDED", REACTIVATE: "ACTIVE", DEACTIVATE: "DEACTIVATED" }[(await body()).decision];
      return reply(200, found);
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
    if (a === "commission-schedules") {
      if (get) return page(state.schedules);
      const item = { id: randomUUID(), versionNumber: state.schedules.length + 1, createdAt: daysAgo(0), ...(await body()) };
      state.schedules.unshift(item);
      return reply(201, item);
    }
    if (a === "commissions") return page(state.commissions);
    return false;
  }

  return { handle };
}
