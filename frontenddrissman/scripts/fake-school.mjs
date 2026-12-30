// Faux backend de l'inscription d'une auto-école (développement et tests seulement). Forfaits et données fictifs.
import { randomUUID } from "node:crypto";
import { tell } from "./fake-notifications.mjs";

export const PLANS = [
  { code: "ESSENTIEL", name: "Essentiel", tagline: "Présentez votre auto-école en ligne.", monthlyPrice: { amount: 49900, currency: "XAF" }, features: ["Fiche établissement", "Support de base"], popular: false },
  { code: "PRO", name: "Pro", tagline: "Boostez votre visibilité.", monthlyPrice: { amount: 99900, currency: "XAF" }, features: ["Mise en avant", "Statistiques avancées"], popular: true },
  { code: "RESEAU", name: "Réseau", tagline: "Développez votre réseau.", monthlyPrice: { amount: 149900, currency: "XAF" }, features: ["Multi-sites", "Accompagnement dédié"], popular: false }
];

/** Les demandes rejoignent les organisations du monde : l'administration les instruit. */
export function createSchoolBackend() {
  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, { world, persona }, send, response) {
    const { organizations: applications, organizationDocuments: documents } = world;
    const owner = persona.user.id;
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const reply = (status, body) => (send(response, status, body), true);
    const own = applications.filter(item => item.owner === owner);
    const publicView = item => ({ ...item, owner: undefined });
    const read = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return Buffer.concat(chunks);
    };

    if (path === "/me/organizations") return reply(200, { items: own.map(publicView).reverse(), page: 0, size: 20, totalItems: own.length });
    if (path === "/organizations" && request.method === "POST") {
      const input = JSON.parse((await read()).toString() || "{}");
      if (!request.headers["idempotency-key"]) return reply(400, { title: "Clé absente", status: 400, code: "VALIDATION_FAILED" });
      const item = { owner, id: randomUUID(), ...input, status: "PENDING", createdAt: new Date().toISOString() };
      applications.push(item);
      tell.applicationReceived(world, item);
      return reply(201, publicView(item));
    }
    const match = /^\/organizations\/([^/]+)\/documents$/.exec(path);
    if (!match || !own.some(item => item.id === match[1])) return false;
    const list = documents.get(match[1]) ?? [];
    documents.set(match[1], list);
    if (request.method === "GET") return reply(200, list);
    const raw = (await read()).toString("latin1");
    const field = name => Buffer.from(new RegExp(`name="${name}"[^\\r]*\\r\\n(?:Content-Type[^\\r]*\\r\\n)?\\r\\n([^\\r]*)`).exec(raw)?.[1] ?? "", "latin1").toString("utf8");
    const item = { id: randomUUID(), label: field("label") || "Pièce", fileName: Buffer.from(/filename="([^"]*)"/.exec(raw)?.[1] ?? "piece.pdf", "latin1").toString("utf8"), uploadedAt: new Date().toISOString() };
    list.push(item);
    return reply(201, item);
  }

  return { handle };
}
