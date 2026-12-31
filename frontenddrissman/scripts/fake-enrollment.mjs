// FAUX backend d'inscription et de paiement (développement et tests e2e uniquement, jamais en production).
// Les données viennent du monde de la session (fake-store.mjs). Le comportement est inventé pour exercer
// le frontend ; il ne remplace pas le contrat (voir docs/DECISIONS.md).
import { randomUUID } from "node:crypto";
import { accountOf, applyPayment, iso, openAccount, openRefund, today } from "./fake-finance.mjs";
import { tell } from "./fake-notifications.mjs";
import { creditQuotas, debitLesson, quotasOf, restoreLesson } from "./fake-planning.mjs";
import { freezeContract, quoteFrom, requiredFor } from "./fake-seed.mjs";

const PDF = Buffer.from("%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

/** Offre dont la création de devis est refusée (OFFER_NOT_AVAILABLE) : sert à tester ce cas d'erreur. */
export const UNAVAILABLE_OFFER = "00000000-0000-4000-b000-000000000007";

/** Une pièce expire le lendemain de sa date de validité : l'état se déduit du jour, il ne s'enregistre pas. */
const dated = document => (document.expiresAt && document.expiresAt < today() && document.status !== "REFUSED" ? { ...document, status: "EXPIRED" } : document);
/** Champs acceptés pour trier les dossiers d'un site. */
const SORTS = ["createdAt", "submittedAt"];

export function createEnrollmentBackend(port) {
  const payments = new Map(); // id -> { world, payment, enrollment, polls, plan }

  const problem = (send, response, status, code, title) => send(response, status, { title, status, code }, "application/problem+json");
  const readBody = async request => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    return Buffer.concat(chunks);
  };

  /** Rejoue la réponse mémorisée si la clé a déjà servi ; 400 sans clé. Retourne `true` si la réponse est déjà partie. */
  function idempotent({ world, token, persona }, request, send, response, scope, compute) {
    const key = request.headers["idempotency-key"];
    world.requests.push({ token, method: request.method, path: request.url, key: key ?? null });
    if (!key) return problem(send, response, 400, "VALIDATION_FAILED", "Idempotency-Key manquante");
    const id = `${persona.user.id}:${scope}:${key}`;
    if (!world.replay.has(id)) world.replay.set(id, compute());
    const { status, body } = world.replay.get(id);
    return send(response, status, body, status >= 400 ? "application/problem+json" : "application/json");
  }

  function settle(entry, outcome) {
    const { world, payment, enrollment } = entry;
    if (payment.status !== "PENDING") return;
    payment.status = outcome;
    payment.reconciledAt = iso(Date.now());
    if (outcome === "FAILED") payment.failureReason = "Paiement refusé par l’opérateur.";
    if (outcome === "SUCCEEDED") applyPayment(world, enrollment, payment);
    // Paiement confirmé après le refus : l'argent est rendu comme les autres versements.
    if (enrollment.status === "REFUSED") openRefund(payment, enrollment.fileDecisionReason, randomUUID);
    tell.paymentSettled(world, enrollment, payment);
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

  const findDocument = (state, documentId) => {
    for (const enrollment of state.enrollments.values()) {
      const document = enrollment.documents.find(item => item.id === documentId);
      if (document) return { enrollment, document };
    }
    return null;
  };
  const sendFile = response => {
    response.writeHead(200, { "Content-Type": "application/octet-stream" });
    response.end(PDF);
  };

  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, session, send, response) {
    const { world: state, token } = session;
    const me = { id: session.persona.user.id, displayName: session.persona.user.displayName };
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = request.method;
    const parts = path.split("/").filter(Boolean);
    const missing = () => problem(send, response, 404, "NOT_FOUND", "Introuvable");
    const page = items => send(response, 200, { items, page: 0, size: 50, totalItems: items.length });

    if (path === "/__test/requests") return send(response, 200, state.requests.filter(item => item.token === token).map(item => ({ method: item.method, path: item.path, key: item.key })));

    if (path === "/document-requirements") return send(response, 200, requirementsInForce(state, url.searchParams.get("licenceCategory")));

    if (path === "/quotes" && method === "POST") {
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      return idempotent(session, request, send, response, "quote", () => {
        const offer = state.offers.find(item => item.id === input.offerId && item.status !== "DRAFT");
        if (!offer) return { status: 404, body: { title: "Offre introuvable", status: 404, code: "NOT_FOUND" } };
        if (offer.id === UNAVAILABLE_OFFER || offer.status !== "PUBLISHED") return { status: 409, body: { title: "Offre indisponible", status: 409, code: "OFFER_NOT_AVAILABLE" } };
        const quote = quoteFrom(offer, randomUUID());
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
      return idempotent(session, request, send, response, "enrollment", () => {
        const quote = state.quotes.get(input.quoteId);
        if (!quote) return { status: 404, body: { title: "Devis introuvable", status: 404, code: "NOT_FOUND" } };
        if (Date.parse(quote.validUntil) <= Date.now()) return { status: 409, body: { title: "Devis expiré", status: 409, code: "QUOTE_EXPIRED" } };
        const offer = [...state.offers, ...state.offerHistory].find(item => item.offerVersionId === quote.offerVersionId);
        const enrollment = {
          id: randomUUID(), student: me, organizationId: state.sites.find(site => site.id === offer.siteId).organizationId,
          siteId: offer.siteId, offerName: offer.name, offerVersionId: quote.offerVersionId, quoteId: quote.id, licenceCategory: offer.licenceCategory, status: "DRAFT", fileStatus: "PENDING", createdAt: iso(Date.now()),
          requiredDocuments: requiredFor(state, offer), documents: [], payments: [], account: null
        };
        state.enrollments.set(enrollment.id, enrollment);
        return { status: 201, body: publicEnrollment(enrollment) };
      });
    }
    if (path === "/me/enrollments") return page([...state.enrollments.values()].filter(item => item.student.id === me.id).reverse().map(publicEnrollment));

    if (parts[0] === "enrollments" && parts[1] && parts[2] === "file-decisions" && method === "POST") {
      const enrollment = state.enrollments.get(parts[1]);
      if (!enrollment) return missing();
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      if (enrollment.status !== "SUBMITTED") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Transition impossible");
      if (input.decision === "COMPLETE" && !enrollment.requiredDocuments.every(type => enrollment.documents.some(document => document.documentType === type && dated(document).status === "VALID"))) return problem(send, response, 422, "DOCUMENTS_NOT_ALL_VALID", "Pièces non validées");
      if (input.decision === "INCOMPLETE" && !input.reason) return problem(send, response, 422, "REASON_REQUIRED", "Motif requis");
      enrollment.fileStatus = input.decision;
      // Le motif d'un dossier incomplet ne concerne plus un dossier déclaré complet.
      enrollment.fileDecisionReason = input.reason || undefined;
      if (input.decision === "COMPLETE") tell.fileComplete(state, enrollment);
      else tell.fileIncomplete(state, enrollment);
      return send(response, 200, publicEnrollment(enrollment));
    }
    if (parts[0] === "enrollments" && parts[1]) {
      const enrollment = state.enrollments.get(parts[1]);
      if (!enrollment) return missing();
      const sub = parts[2];
      if (!sub && method === "GET") return send(response, 200, publicEnrollment(enrollment));
      if (sub === "documents" && method === "GET") {
        const documents = enrollment.documents.map(dated);
        return send(response, 200, { documents, missing: enrollment.requiredDocuments.filter(type => !documents.some(document => document.documentType === type)), expired: documents.filter(document => document.status === "EXPIRED").map(document => document.documentType) });
      }
      if (sub === "documents" && method === "POST") {
        state.requests.push({ token, method, path: request.url, key: null });
        const body = (await readBody(request)).toString("latin1");
        const type = /name="documentType"\r\n\r\n([A-Z_]+)/.exec(body)?.[1];
        const fileName = /filename="([^"]*)"/.exec(body)?.[1] ?? "piece";
        if (!type || !enrollment.requiredDocuments.includes(type)) return problem(send, response, 400, "VALIDATION_FAILED", "Type de pièce invalide");
        const version = enrollment.documents.filter(document => document.documentType === type).length + 1;
        // Un fichier nommé « refuse… » est rejeté par le faux secrétariat : sert à tester le remplacement d'une pièce.
        const refused = fileName.startsWith("refuse");
        const document = { id: randomUUID(), documentType: type, versionNumber: version, fileName, status: refused ? "REFUSED" : "PENDING", uploadedAt: iso(Date.now()), ...(refused ? { rejectionReason: "Document illisible." } : {}) };
        enrollment.documents = [...enrollment.documents.filter(item => item.documentType !== type), document];
        if (enrollment.status !== "DRAFT") tell.documentReplaced(state, enrollment, type);
        return send(response, 201, document);
      }
      if (sub === "submission" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(session, request, send, response, `submit:${enrollment.id}`, () => {
          if (enrollment.status !== "DRAFT") return { status: 409, body: { title: "Transition impossible", status: 409, code: "INVALID_STATUS_TRANSITION" } };
          if (input.termsAccepted !== true || input.termsVersion !== enrollment.offerVersionId) return { status: 422, body: { title: "Conditions", status: 422, code: "CONSENT_MISSING" } };
          if (!enrollment.requiredDocuments.every(type => enrollment.documents.some(document => document.documentType === type && !["REFUSED", "EXPIRED"].includes(dated(document).status)))) return { status: 422, body: { title: "Pièces", status: 422, code: "DOCUMENTS_NOT_ALL_VALID" } };
          const quote = state.quotes.get(enrollment.quoteId);
          enrollment.status = "SUBMITTED";
          // « En attente » jusqu'à la première décision du secrétariat sur une pièce.
          enrollment.fileStatus = "PENDING";
          enrollment.submittedAt = iso(Date.now());
          enrollment.contract = freezeContract(enrollment, quote, [...state.offers, ...state.offerHistory].find(item => item.offerVersionId === quote.offerVersionId), randomUUID());
          enrollment.account = openAccount(enrollment, quote, () => randomUUID());
          tell.fileSubmitted(state, enrollment);
          return { status: 200, body: publicEnrollment(enrollment) };
        });
      }
      if (sub === "contract" && method === "GET") {
        if (enrollment.status === "DRAFT") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Dossier non soumis");
        return send(response, 200, enrollment.contract);
      }
      if (sub === "quotas" && method === "GET") {
        if (enrollment.status !== "ACTIVE") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Inscription non active");
        return send(response, 200, quotasOf(state, enrollment.id));
      }
      if (sub === "evaluations" && method === "GET") {
        return page(state.evaluations.filter(item => item.enrollmentId === enrollment.id).map(item => item.evaluation).reverse());
      }
      if (sub === "exam-eligibility" && method === "GET") return send(response, 200, { fileComplete: enrollment.fileStatus === "COMPLETE", accountCompliant: true, theoryValidated: false, favorableOpinion: false, eligible: false, upcomingSessions: [], presentations: [] });
      if (sub === "__test-activate" && method === "POST") {
        enrollment.status = "ACTIVE";
        enrollment.fileStatus = "COMPLETE";
        enrollment.activatedAt = iso(Date.now());
        creditQuotas(state, enrollment);
        const make = (days, hour) => {
          const start = new Date(Date.now() + days * 86_400_000);
          start.setUTCHours(hour, 0, 0, 0);
          return { id: randomUUID(), enrollmentId: enrollment.id, siteId: enrollment.siteId, student: enrollment.student, instructor: { id: "00000000-0000-4000-8000-0000000000aa", displayName: "M. Tchinda" }, vehicle: { id: "00000000-0000-4000-8000-0000000000bb", registration: "LT-123-AB" }, startsAt: iso(start), endsAt: iso(start.getTime() + 7_200_000), durationMinutes: 120, meetingPoint: "Devant l’auto-école", status: "PLANNED", version: 1 };
        };
        state.lessons.push(make(5, 8), make(2, 8));
        return send(response, 200, publicEnrollment(enrollment));
      }
      if (sub === "account" && method === "GET") return enrollment.account ? send(response, 200, accountOf(enrollment)) : problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Dossier non soumis");
      if (sub === "payments" && method === "GET") return page([...enrollment.payments].reverse().map(item => item.payment));
      if (sub === "payments" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(session, request, send, response, `pay:${enrollment.id}`, () => {
          const installment = enrollment.account?.installments.find(item => item.id === input.installmentId);
          if (!installment) return { status: 404, body: { title: "Échéance introuvable", status: 404, code: "NOT_FOUND" } };
          if (enrollment.status === "REFUSED") return { status: 409, body: { title: "Inscription refusée", status: 409, code: "INVALID_STATUS_TRANSITION" } };
          if (installment.status === "PAID") return { status: 409, body: { title: "Déjà payée", status: 409, code: "INSTALLMENT_ALREADY_PAID" } };
          const mobile = input.method !== "CARD";
          if (mobile && !/^237 ?6\d{8}$/.test(String(input.phone ?? ""))) return { status: 400, body: { title: "Numéro invalide", status: 400, code: "VALIDATION_FAILED", errors: [{ field: "phone", message: "Numéro invalide" }] } };
          const id = randomUUID();
          const payment = { id, enrollmentId: enrollment.id, installmentId: installment.id, installmentRank: installment.rank, student: enrollment.student, offerName: enrollment.offerName, amount: installment.amount, method: input.method, status: "PENDING", providerReference: `FAKE-${id.slice(0, 8)}`, createdAt: iso(Date.now()) };
          if (!mobile) payment.redirectUrl = `http://127.0.0.1:${port}/pay/${id}?return=${encodeURIComponent(input.returnUrl ?? "")}`;
          const entry = { world: state, payment, enrollment, polls: 0, plan: mobile && String(input.phone).endsWith("00") ? "FAILED" : "SUCCEEDED" };
          payments.set(id, entry);
          enrollment.payments.push(entry);
          return { status: 201, body: payment };
        });
      }
    }

    if (path === "/me/lessons" && method === "GET") {
      const from = Date.parse(url.searchParams.get("from") ?? "") || 0;
      const to = Date.parse(url.searchParams.get("to") ?? "") || Number.MAX_SAFE_INTEGER;
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      const inWindow = state.lessons.filter(lesson => (lesson.student.id === me.id || lesson.instructor.id === me.id) && Date.parse(lesson.startsAt) >= from && Date.parse(lesson.startsAt) < to).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
      return send(response, 200, { items: inWindow.slice(number * size, (number + 1) * size), page: number, size, totalItems: inWindow.length });
    }
    if (parts[0] === "lessons" && parts[1]) {
      const lesson = state.lessons.find(item => item.id === parts[1]);
      if (!lesson) return missing();
      if (!parts[2] && method === "GET") return send(response, 200, lesson);
      if (parts[2] === "absence-reports" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(session, request, send, response, `absence:${lesson.id}`, () => {
          if (lesson.status === "PLANNED" && Date.parse(lesson.startsAt) <= Date.now()) return { status: 409, body: { title: "Séance commencée", status: 409, code: "LESSON_ALREADY_STARTED" } };
          if (lesson.status !== "PLANNED") return { status: 409, body: { title: "Séance non planifiée", status: 409, code: "LESSON_NOT_PLANNED" } };
          if (typeof input.reason !== "string" || input.reason.trim().length < 3) return { status: 400, body: { title: "Motif requis", status: 400, code: "VALIDATION_FAILED", errors: [{ field: "reason", message: "Motif requis" }] } };
          // L'élève n'est jamais pénalisé pour une absence signalée par le moniteur.
          const inTime = lesson.instructor.id === me.id || Date.parse(lesson.startsAt) - Date.now() >= 86_400_000;
          lesson.status = inTime ? "CANCELLED" : "ABSENT";
          lesson.absenceType = inTime ? "REPORTED_IN_TIME" : "LATE_CANCELLATION";
          lesson.version += 1;
          if (!inTime) debitLesson(state, lesson);
          const report = { id: randomUUID(), siteId: lesson.siteId, lessonId: lesson.id, reportedBy: me, reason: input.reason, type: lesson.absenceType, reportedAt: iso(Date.now()), status: inTime ? "RECORDED" : "AWAITING_JUSTIFICATION", restoredMinutes: inTime ? lesson.durationMinutes : 0, ...(inTime ? {} : { justificationDeadline: iso(Date.now() + 172_800_000) }) };
          state.absences.set(report.id, report);
          tell.absenceReported(state, lesson, me.id);
          return { status: 201, body: report };
        });
      }
    }
    if (parts[0] === "absence-reports" && parts[1] && parts[2] === "documents" && method === "POST") {
      const report = state.absences.get(parts[1]);
      if (!report) return missing();
      state.requests.push({ token, method, path: request.url, key: null });
      await readBody(request);
      if (report.justificationDeadline && Date.parse(report.justificationDeadline) < Date.now()) return problem(send, response, 409, "JUSTIFICATION_DEADLINE_PASSED", "Délai dépassé");
      report.status = "JUSTIFICATION_SUBMITTED";
      tell.justificationSubmitted(state, report);
      return send(response, 201, report);
    }

    if (parts[0] === "sites" && parts[2] === "enrollments" && method === "GET") {
      const { status, fileStatus, q } = Object.fromEntries(url.searchParams);
      const wanted = q?.trim().toLowerCase();
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      const sort = url.searchParams.get("sort") ?? "-createdAt";
      const [field, direction] = sort.startsWith("-") ? [sort.slice(1), -1] : [sort, 1];
      if (!SORTS.includes(field)) return problem(send, response, 400, "VALIDATION_FAILED", "Tri non autorisé");
      // Un dossier sans date (brouillon non soumis) passe toujours en dernier.
      const byDate = (a, b) => (a[field] && b[field] ? direction * a[field].localeCompare(b[field]) : Number(!a[field]) - Number(!b[field]));
      const found = [...state.enrollments.values()].filter(item => item.siteId === parts[1] && (!status || item.status === status) && (!fileStatus || item.fileStatus === fileStatus) && (!wanted || item.student.displayName.toLowerCase().includes(wanted))).sort(byDate);
      return send(response, 200, { items: found.slice(number * size, (number + 1) * size).map(publicEnrollment), page: number, size, totalItems: found.length });
    }
    if (parts[0] === "sites" && parts[2] === "absence-reports" && method === "GET") {
      const wanted = url.searchParams.get("status");
      return page([...state.absences.values()].filter(item => item.siteId === parts[1] && (!wanted || item.status === wanted)));
    }
    if (parts[0] === "enrollment-documents" && parts[1]) {
      const found = findDocument(state, parts[1]);
      if (!found) return missing();
      if (parts[2] === "content") return sendFile(response);
      if (parts[2] === "decisions" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        if (input.decision === "REJECT" && !input.reason) return problem(send, response, 422, "REASON_REQUIRED", "Motif requis");
        if (found.document.status !== "PENDING") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Pièce déjà traitée");
        found.document.status = input.decision === "VALIDATE" ? "VALID" : "REFUSED";
        if (input.expiresAt) found.document.expiresAt = input.expiresAt;
        // La première décision ouvre l'examen du dossier.
        if (found.enrollment.status === "SUBMITTED" && found.enrollment.fileStatus === "PENDING") found.enrollment.fileStatus = "UNDER_REVIEW";
        if (input.decision === "REJECT") {
          found.document.rejectionReason = input.reason;
          tell.documentRejected(state, found.enrollment, found.document);
        }
        return send(response, 200, dated(found.document));
      }
    }
    if (parts[0] === "absence-reports" && parts[1] && (parts[2] === "document" || parts[2] === "decisions")) {
      const report = state.absences.get(parts[1]);
      if (!report) return missing();
      if (parts[2] === "document") return sendFile(response);
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      if (report.status !== "JUSTIFICATION_SUBMITTED") return problem(send, response, 409, "JUSTIFICATION_NOT_SUBMITTED", "Aucun justificatif");
      if (!input.reason?.trim()) return problem(send, response, 422, "REASON_REQUIRED", "Motif requis");
      report.status = input.decision === "JUSTIFY" ? "JUSTIFIED" : "JUSTIFICATION_REJECTED";
      // Absence justifiée : la séance change de cas et les minutes décomptées sont rendues (RM-008, EF-SEC-003).
      const lesson = state.lessons.find(item => item.id === report.lessonId);
      if (input.decision === "JUSTIFY" && lesson?.status === "ABSENT") {
        Object.assign(lesson, { absenceType: "JUSTIFIED", version: lesson.version + 1 });
        Object.assign(report, { type: "JUSTIFIED", restoredMinutes: restoreLesson(state, lesson) });
      }
      tell.justificationDecided(state, report, input.reason);
      return send(response, 200, report);
    }

    if (parts[0] === "payments" && parts[1]) {
      const entry = payments.get(parts[1]) ?? [...state.enrollments.values()].flatMap(item => item.payments).find(item => item.payment.id === parts[1]);
      if (!entry) return missing();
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

  /** Pour chaque permis : la liste en vigueur, puis celles qui prendront effet plus tard. */
  function requirementsInForce(state, licenceCategory) {
    const upcoming = item => Date.parse(item.effectiveFrom) > Date.now();
    const last = item => !state.documentRequirements.some(other => other.licenceCategory === item.licenceCategory && !upcoming(other) && other.versionNumber > item.versionNumber);
    return state.documentRequirements.filter(item => (!licenceCategory || item.licenceCategory === licenceCategory) && (upcoming(item) || last(item))).sort((a, b) => a.licenceCategory.localeCompare(b.licenceCategory) || a.effectiveFrom.localeCompare(b.effectiveFrom));
  }

  const HIDDEN = ["documents", "requiredDocuments", "payments", "account", "contract"];
  const publicEnrollment = enrollment => Object.fromEntries(Object.entries(enrollment).filter(([key]) => !HIDDEN.includes(key)));
  return { handle, providerPage, publicEnrollment };
}
