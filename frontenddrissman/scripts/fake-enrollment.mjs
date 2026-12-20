// FAUX backend d'inscription et de paiement (développement et tests e2e uniquement, jamais en production).
// État en mémoire, séparé par jeton : chaque connexion repart de zéro. Le comportement est inventé pour exercer
// le frontend ; il ne remplace pas le contrat (voir docs/DECISIONS.md).
import { randomUUID } from "node:crypto";

const PDF = Buffer.from("%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
const REQUIRED = ["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO"];
const money = amount => ({ amount, currency: "XAF" });
const iso = date => new Date(date).toISOString();

/** Offre dont la création de devis est refusée (OFFER_NOT_AVAILABLE) : sert à tester ce cas d'erreur. */
export const UNAVAILABLE_OFFER = "00000000-0000-4000-b000-000000000003";

export function createEnrollmentBackend({ offers, port }) {
  const states = new Map();
  const payments = new Map(); // id -> { token, payment, polls, plan }
  const stateOf = token => {
    if (!states.has(token)) states.set(token, { quotes: new Map(), enrollments: new Map(), replay: new Map(), requests: [] });
    return states.get(token);
  };

  const problem = (send, response, status, code, title) => send(response, status, { title, status, code }, "application/problem+json");
  const readBody = async request => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    return Buffer.concat(chunks);
  };

  /** Rejoue la réponse mémorisée si la clé a déjà servi ; 400 sans clé. Retourne `true` si la réponse est déjà partie. */
  function idempotent(state, request, send, response, scope, compute) {
    const key = request.headers["idempotency-key"];
    state.requests.push({ method: request.method, path: request.url, key: key ?? null });
    if (!key) return problem(send, response, 400, "VALIDATION_FAILED", "Idempotency-Key manquante");
    const id = `${scope}:${key}`;
    if (!state.replay.has(id)) state.replay.set(id, compute());
    const { status, body } = state.replay.get(id);
    return send(response, status, body, status >= 400 ? "application/problem+json" : "application/json");
  }

  function settle(entry, outcome) {
    const { payment, token } = entry;
    if (payment.status !== "PENDING") return;
    payment.status = outcome;
    payment.reconciledAt = iso(Date.now());
    if (outcome === "FAILED") payment.failureReason = "Paiement refusé par l’opérateur.";
    if (outcome === "SUCCEEDED") {
      const enrollment = stateOf(token).enrollments.get(payment.enrollmentId);
      const installment = enrollment.account.installments.find(item => item.id === payment.installmentId);
      installment.status = "PAID";
      installment.paidAt = iso(Date.now());
      enrollment.account.paid = money(enrollment.account.paid.amount + payment.amount.amount);
      enrollment.account.balance = money(enrollment.account.balance.amount - payment.amount.amount);
    }
  }

  /** Pages du faux fournisseur de carte, sans authentification : `/pay/{id}` puis `/pay/{id}/done`. */
  function providerPage(request, url, send, response) {
    const [, , id, action] = url.pathname.split("/");
    const entry = payments.get(id);
    if (!entry) return send(response, 404, "Paiement inconnu", "text/plain");
    const back = url.searchParams.get("return") ?? "";
    if (action === "done") {
      settle(entry, url.searchParams.get("result") === "ok" ? "SUCCEEDED" : "FAILED");
      response.writeHead(302, { Location: back });
      return response.end();
    }
    const link = result => `/pay/${id}/done?result=${result}&return=${encodeURIComponent(back)}`;
    return send(response, 200, `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Faux fournisseur de carte</title><h1>Faux fournisseur de carte</h1><p>Montant : ${entry.payment.amount.amount} XAF</p><p><a href="${link("ok")}">Payer</a></p><p><a href="${link("ko")}">Refuser</a></p>`, "text/html; charset=utf-8");
  }

  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, token, send, response) {
    const state = stateOf(token);
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = request.method;
    const parts = path.split("/").filter(Boolean);
    const missing = () => problem(send, response, 404, "NOT_FOUND", "Introuvable");
    const page = items => send(response, 200, { items, page: 0, size: 50, totalItems: items.length });

    if (path === "/__test/requests") return send(response, 200, state.requests);

    if (path === "/document-requirements") return send(response, 200, [{ licenceCategory: "B", documents: REQUIRED, versionNumber: 1, effectiveFrom: "2026-01-01" }]);

    if (path === "/quotes" && method === "POST") {
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      return idempotent(state, request, send, response, "quote", () => {
        const offer = offers.find(item => item.id === input.offerId);
        if (!offer) return { status: 404, body: { title: "Offre introuvable", status: 404, code: "NOT_FOUND" } };
        if (offer.id === UNAVAILABLE_OFFER) return { status: 409, body: { title: "Offre indisponible", status: 409, code: "OFFER_NOT_AVAILABLE" } };
        const quote = {
          id: randomUUID(), offerId: offer.id, offerVersionId: offer.offerVersionId,
          lines: [{ label: "Formation", amount: offer.trainingPrice }, ...(offer.examFeeIncluded ? [{ label: "Frais d’examen", amount: offer.examFee }] : [])],
          total: offer.totalPrice, theoryMinutes: offer.theoryMinutes, practicalMinutes: offer.practicalMinutes,
          installments: offer.installments, createdAt: iso(Date.now()), validUntil: iso(Date.now() + 3_600_000)
        };
        state.quotes.set(quote.id, quote);
        return { status: 201, body: quote };
      });
    }
    if (parts[0] === "quotes" && parts[1] && method === "GET") {
      const quote = state.quotes.get(parts[1]);
      return quote ? send(response, 200, quote) : missing();
    }

    if (path === "/enrollments" && method === "POST") {
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      return idempotent(state, request, send, response, "enrollment", () => {
        const quote = state.quotes.get(input.quoteId);
        if (!quote) return { status: 404, body: { title: "Devis introuvable", status: 404, code: "NOT_FOUND" } };
        if (Date.parse(quote.validUntil) <= Date.now()) return { status: 409, body: { title: "Devis expiré", status: 409, code: "QUOTE_EXPIRED" } };
        const offer = offers.find(item => item.id === quote.offerId);
        const enrollment = {
          id: randomUUID(), student: { id: "00000000-0000-4000-8000-0000000000ff", displayName: "Compte de test" }, organizationId: "00000000-0000-4000-a000-000000000001",
          siteId: offer.siteId, offerVersionId: quote.offerVersionId, quoteId: quote.id, licenceCategory: "B", status: "DRAFT", fileStatus: "PENDING", createdAt: iso(Date.now()),
          documents: [], payments: [], account: null
        };
        state.enrollments.set(enrollment.id, enrollment);
        return { status: 201, body: publicEnrollment(enrollment) };
      });
    }
    if (path === "/me/enrollments") return page([...state.enrollments.values()].reverse().map(publicEnrollment));

    if (parts[0] === "enrollments" && parts[1]) {
      const enrollment = state.enrollments.get(parts[1]);
      if (!enrollment) return missing();
      const sub = parts[2];
      if (!sub && method === "GET") return send(response, 200, publicEnrollment(enrollment));
      if (sub === "documents" && method === "GET") {
        const latest = type => enrollment.documents.some(document => document.documentType === type);
        return send(response, 200, { documents: enrollment.documents, missing: REQUIRED.filter(type => !latest(type)), expired: [] });
      }
      if (sub === "documents" && method === "POST") {
        state.requests.push({ method, path: request.url, key: null });
        const body = (await readBody(request)).toString("latin1");
        const type = /name="documentType"\r\n\r\n([A-Z_]+)/.exec(body)?.[1];
        const fileName = /filename="([^"]*)"/.exec(body)?.[1] ?? "piece";
        if (!type || !REQUIRED.includes(type)) return problem(send, response, 400, "VALIDATION_FAILED", "Type de pièce invalide");
        const version = enrollment.documents.filter(document => document.documentType === type).length + 1;
        const document = { id: randomUUID(), documentType: type, versionNumber: version, fileName, status: "PENDING", uploadedAt: iso(Date.now()) };
        enrollment.documents = [...enrollment.documents.filter(item => item.documentType !== type), document];
        return send(response, 201, document);
      }
      if (sub === "submission" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(state, request, send, response, `submit:${enrollment.id}`, () => {
          if (enrollment.status !== "DRAFT") return { status: 409, body: { title: "Transition impossible", status: 409, code: "INVALID_STATUS_TRANSITION" } };
          if (input.termsAccepted !== true || input.termsVersion !== enrollment.offerVersionId) return { status: 422, body: { title: "Conditions", status: 422, code: "CONSENT_MISSING" } };
          if (!REQUIRED.every(type => enrollment.documents.some(document => document.documentType === type))) return { status: 422, body: { title: "Pièces", status: 422, code: "DOCUMENTS_NOT_ALL_VALID" } };
          const quote = state.quotes.get(enrollment.quoteId);
          enrollment.status = "SUBMITTED";
          enrollment.fileStatus = "UNDER_REVIEW";
          enrollment.submittedAt = iso(Date.now());
          enrollment.account = {
            enrollmentId: enrollment.id, netDue: quote.total, paid: money(0), adjustments: money(0), balance: quote.total, charges: [],
            installments: quote.installments.map(item => ({ id: randomUUID(), rank: item.rank, amount: item.amount, dueDate: iso(Date.now() + item.dueDaysAfterSubmission * 86_400_000).slice(0, 10), status: "DUE" }))
          };
          return { status: 200, body: publicEnrollment(enrollment) };
        });
      }
      if (sub === "account" && method === "GET") return enrollment.account ? send(response, 200, enrollment.account) : problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Dossier non soumis");
      if (sub === "payments" && method === "GET") return page([...enrollment.payments].reverse().map(item => item.payment));
      if (sub === "payments" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(state, request, send, response, `pay:${enrollment.id}`, () => {
          const installment = enrollment.account?.installments.find(item => item.id === input.installmentId);
          if (!installment) return { status: 404, body: { title: "Échéance introuvable", status: 404, code: "NOT_FOUND" } };
          if (installment.status === "PAID") return { status: 409, body: { title: "Déjà payée", status: 409, code: "INSTALLMENT_ALREADY_PAID" } };
          const mobile = input.method !== "CARD";
          if (mobile && !/^237 ?6\d{8}$/.test(String(input.phone ?? ""))) return { status: 400, body: { title: "Numéro invalide", status: 400, code: "VALIDATION_FAILED", errors: [{ field: "phone", message: "Numéro invalide" }] } };
          const id = randomUUID();
          const payment = { id, enrollmentId: enrollment.id, installmentId: installment.id, amount: installment.amount, method: input.method, status: "PENDING", providerReference: `FAKE-${id.slice(0, 8)}`, createdAt: iso(Date.now()) };
          if (!mobile) payment.redirectUrl = `http://127.0.0.1:${port}/pay/${id}?return=${encodeURIComponent(input.returnUrl ?? "")}`;
          const entry = { token, payment, polls: 0, plan: mobile && String(input.phone).endsWith("00") ? "FAILED" : "SUCCEEDED" };
          payments.set(id, entry);
          enrollment.payments.push(entry);
          return { status: 201, body: payment };
        });
      }
    }

    if (parts[0] === "payments" && parts[1]) {
      const entry = payments.get(parts[1]);
      if (!entry || entry.token !== token) return missing();
      if (parts[2] === "receipt") {
        if (entry.payment.status !== "SUCCEEDED") return problem(send, response, 409, "PAYMENT_NOT_SUCCEEDED", "Paiement non confirmé");
        response.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="recu.pdf"` });
        return response.end(PDF);
      }
      entry.polls += 1;
      // Mobile Money : l'opérateur répond à la deuxième lecture. Carte : seul le faux fournisseur conclut.
      if (entry.payment.method !== "CARD" && entry.polls >= 2) settle(entry, entry.plan);
      return send(response, 200, entry.payment);
    }
    return false;
  }

  const publicEnrollment = ({ documents, payments: _payments, account, ...enrollment }) => enrollment;
  return { handle, providerPage };
}
