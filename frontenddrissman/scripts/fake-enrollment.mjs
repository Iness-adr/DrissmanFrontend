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
    if (!states.has(token)) states.set(token, { quotes: new Map(), enrollments: new Map(), replay: new Map(), requests: [], lessons: [], absences: new Map(), seeded: false });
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

  /** Dossiers et absences de démonstration pour le secrétariat (créés à la première lecture d'un site). */
  function seedSite(state, siteId) {
    if (state.seeded) return;
    state.seeded = true;
    const dossier = (name, index, extra = {}) => {
      const id = randomUUID();
      const documents = REQUIRED.map(type => ({ id: randomUUID(), documentType: type, versionNumber: 1, fileName: `${type.toLowerCase()}.pdf`, status: "PENDING", uploadedAt: iso(Date.now()) }));
      state.enrollments.set(id, {
        id, student: { id: randomUUID(), displayName: name }, organizationId: "00000000-0000-4000-8000-00000000000a", siteId, offerVersionId: randomUUID(), quoteId: randomUUID(), licenceCategory: "B", offerName: index === 2 ? "Permis B – Confort" : "Permis B – Classique",
        status: "SUBMITTED", fileStatus: "UNDER_REVIEW", createdAt: iso(Date.now() - index * 60_000), submittedAt: iso(Date.now() - index * 60_000), documents, payments: [], account: null, ...extra
      });
    };
    dossier("Candidate Alpha", 1);
    dossier("Candidat Bravo", 2);
    dossier("Candidate Charlie", 3, { fileStatus: "COMPLETE" });
    for (const [name, status] of [["Candidat Delta", "JUSTIFICATION_SUBMITTED"], ["Candidate Echo", "AWAITING_JUSTIFICATION"]]) {
      const id = randomUUID();
      state.absences.set(id, { id, siteId, lessonId: randomUUID(), reportedBy: { id: randomUUID(), displayName: name }, reason: "Rendez-vous médical", type: "LATE_CANCELLATION", reportedAt: iso(Date.now() - 3_600_000), justificationDeadline: iso(Date.now() + 86_400_000), status, restoredMinutes: 0 });
    }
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
          siteId: offer.siteId, offerName: offer.name, offerVersionId: quote.offerVersionId, quoteId: quote.id, licenceCategory: "B", status: "DRAFT", fileStatus: "PENDING", createdAt: iso(Date.now()),
          documents: [], payments: [], account: null
        };
        state.enrollments.set(enrollment.id, enrollment);
        return { status: 201, body: publicEnrollment(enrollment) };
      });
    }
    if (path === "/me/enrollments") return page([...state.enrollments.values()].reverse().map(publicEnrollment));

    if (parts[0] === "enrollments" && parts[1] && parts[2] === "file-decisions" && method === "POST") {
      const enrollment = state.enrollments.get(parts[1]);
      if (!enrollment) return missing();
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      if (enrollment.status !== "SUBMITTED") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Transition impossible");
      if (input.decision === "COMPLETE" && !REQUIRED.every(type => enrollment.documents.some(document => document.documentType === type && document.status === "VALID"))) return problem(send, response, 422, "DOCUMENTS_NOT_ALL_VALID", "Pièces non validées");
      if (input.decision === "INCOMPLETE" && !input.reason) return problem(send, response, 422, "REASON_REQUIRED", "Motif requis");
      enrollment.fileStatus = input.decision;
      if (input.reason) enrollment.fileDecisionReason = input.reason;
      return send(response, 200, publicEnrollment(enrollment));
    }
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
        // Un fichier nommé « refuse… » est rejeté par le faux secrétariat : sert à tester le remplacement d'une pièce.
        const refused = fileName.startsWith("refuse");
        const document = { id: randomUUID(), documentType: type, versionNumber: version, fileName, status: refused ? "REFUSED" : "PENDING", uploadedAt: iso(Date.now()), ...(refused ? { rejectionReason: "Document illisible." } : {}) };
        enrollment.documents = [...enrollment.documents.filter(item => item.documentType !== type), document];
        return send(response, 201, document);
      }
      if (sub === "submission" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(state, request, send, response, `submit:${enrollment.id}`, () => {
          if (enrollment.status !== "DRAFT") return { status: 409, body: { title: "Transition impossible", status: 409, code: "INVALID_STATUS_TRANSITION" } };
          if (input.termsAccepted !== true || input.termsVersion !== enrollment.offerVersionId) return { status: 422, body: { title: "Conditions", status: 422, code: "CONSENT_MISSING" } };
          if (!REQUIRED.every(type => enrollment.documents.some(document => document.documentType === type && document.status !== "REFUSED"))) return { status: 422, body: { title: "Pièces", status: 422, code: "DOCUMENTS_NOT_ALL_VALID" } };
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
      if (sub === "contract" && method === "GET") {
        if (enrollment.status === "DRAFT") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Dossier non soumis");
        const quote = state.quotes.get(enrollment.quoteId);
        return send(response, 200, { id: randomUUID(), enrollmentId: enrollment.id, offerVersionId: enrollment.offerVersionId, totalPrice: quote.total, examFee: money(25000), theoryMinutes: quote.theoryMinutes, practicalMinutes: quote.practicalMinutes, cancellationPolicy: "Annulation possible jusqu’à 24 h avant la séance.", acceptedAt: enrollment.submittedAt, amendments: [] });
      }
      if (sub === "quotas" && method === "GET") {
        if (enrollment.status !== "ACTIVE") return problem(send, response, 409, "INVALID_STATUS_TRANSITION", "Inscription non active");
        const quote = state.quotes.get(enrollment.quoteId);
        const lessons = state.lessons.filter(lesson => lesson.enrollmentId === enrollment.id);
        const sum = status => lessons.filter(lesson => lesson.status === status).reduce((total, lesson) => total + lesson.durationMinutes, 0);
        const balance = (purchased, planned) => ({ purchasedMinutes: purchased, plannedMinutes: planned, completedMinutes: sum("COMPLETED"), cancelledMinutes: sum("CANCELLED"), remainingMinutes: purchased - planned - sum("COMPLETED") });
        return send(response, 200, { theory: balance(quote.theoryMinutes, 0), practice: balance(quote.practicalMinutes, sum("PLANNED")), movements: [] });
      }
      if (sub === "evaluations" && method === "GET") {
        const lesson = state.lessons.find(item => item.enrollmentId === enrollment.id);
        return page(enrollment.status === "ACTIVE" && lesson ? [{ id: randomUUID(), lessonId: lesson.id, versionNumber: 1, vehicleKnowledge: 4, traffic: 6, parking: 4.5, total: 14.5, thresholdsMet: true, evaluatedAt: enrollment.activatedAt }] : []);
      }
      if (sub === "exam-eligibility" && method === "GET") return send(response, 200, { fileComplete: enrollment.fileStatus === "COMPLETE", accountCompliant: true, theoryValidated: false, favorableOpinion: false, eligible: false, upcomingSessions: [], presentations: [] });
      if (sub === "__test-activate" && method === "POST") {
        enrollment.status = "ACTIVE";
        enrollment.fileStatus = "COMPLETE";
        enrollment.activatedAt = iso(Date.now());
        const make = (days, hour) => {
          const start = new Date(Date.now() + days * 86_400_000);
          start.setUTCHours(hour, 0, 0, 0);
          return { id: randomUUID(), enrollmentId: enrollment.id, siteId: enrollment.siteId, student: enrollment.student, instructor: { id: "00000000-0000-4000-8000-0000000000aa", displayName: "M. Tchinda" }, vehicle: { id: "00000000-0000-4000-8000-0000000000bb", registration: "LT-123-AB" }, startsAt: iso(start), endsAt: iso(start.getTime() + 7_200_000), durationMinutes: 120, meetingPoint: "Devant l’auto-école", status: "PLANNED", version: 1 };
        };
        state.lessons.push(make(5, 8), make(2, 8));
        return send(response, 200, publicEnrollment(enrollment));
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

    if (path === "/me/lessons" && method === "GET") {
      const from = Date.parse(url.searchParams.get("from") ?? "") || 0;
      const to = Date.parse(url.searchParams.get("to") ?? "") || Number.MAX_SAFE_INTEGER;
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      const inWindow = state.lessons.filter(lesson => Date.parse(lesson.startsAt) >= from && Date.parse(lesson.startsAt) < to).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
      return send(response, 200, { items: inWindow.slice(number * size, (number + 1) * size), page: number, size, totalItems: inWindow.length });
    }
    if (parts[0] === "lessons" && parts[1]) {
      const lesson = state.lessons.find(item => item.id === parts[1]);
      if (!lesson) return missing();
      if (!parts[2] && method === "GET") return send(response, 200, lesson);
      if (parts[2] === "absence-reports" && method === "POST") {
        const input = JSON.parse((await readBody(request)).toString() || "{}");
        return idempotent(state, request, send, response, `absence:${lesson.id}`, () => {
          if (lesson.status !== "PLANNED") return { status: 409, body: { title: "Transition impossible", status: 409, code: "INVALID_STATUS_TRANSITION" } };
          if (typeof input.reason !== "string" || input.reason.trim().length < 3) return { status: 400, body: { title: "Motif requis", status: 400, code: "VALIDATION_FAILED", errors: [{ field: "reason", message: "Motif requis" }] } };
          const inTime = Date.parse(lesson.startsAt) - Date.now() > 86_400_000;
          lesson.status = inTime ? "CANCELLED" : "ABSENT";
          lesson.absenceType = inTime ? "REPORTED_IN_TIME" : "LATE_CANCELLATION";
          const report = { id: randomUUID(), lessonId: lesson.id, reportedBy: lesson.student, reason: input.reason, type: lesson.absenceType, reportedAt: iso(Date.now()), status: inTime ? "RECORDED" : "AWAITING_JUSTIFICATION", restoredMinutes: inTime ? lesson.durationMinutes : 0, ...(inTime ? {} : { justificationDeadline: iso(Date.now() + 172_800_000) }) };
          state.absences.set(report.id, report);
          return { status: 201, body: report };
        });
      }
    }
    if (parts[0] === "absence-reports" && parts[1] && parts[2] === "documents" && method === "POST") {
      const report = state.absences.get(parts[1]);
      if (!report) return missing();
      state.requests.push({ method, path: request.url, key: null });
      await readBody(request);
      report.status = "JUSTIFICATION_SUBMITTED";
      return send(response, 201, report);
    }

    if (parts[0] === "sites" && parts[2] === "enrollments" && method === "GET") {
      seedSite(state, parts[1]);
      const { status, fileStatus, q } = Object.fromEntries(url.searchParams);
      const wanted = q?.trim().toLowerCase();
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      const found = [...state.enrollments.values()].filter(item => item.siteId === parts[1] && (!status || item.status === status) && (!fileStatus || item.fileStatus === fileStatus) && (!wanted || item.student.displayName.toLowerCase().includes(wanted))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(response, 200, { items: found.slice(number * size, (number + 1) * size).map(publicEnrollment), page: number, size, totalItems: found.length });
    }
    if (parts[0] === "sites" && parts[2] === "absence-reports" && method === "GET") {
      seedSite(state, parts[1]);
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
        if (input.decision === "REJECT") found.document.rejectionReason = input.reason;
        return send(response, 200, found.document);
      }
    }
    if (parts[0] === "absence-reports" && parts[1] && (parts[2] === "document" || parts[2] === "decisions")) {
      const report = state.absences.get(parts[1]);
      if (!report) return missing();
      if (parts[2] === "document") return sendFile(response);
      const input = JSON.parse((await readBody(request)).toString() || "{}");
      if (report.status !== "JUSTIFICATION_SUBMITTED") return problem(send, response, 409, "JUSTIFICATION_NOT_SUBMITTED", "Aucun justificatif");
      report.status = input.decision === "JUSTIFY" ? "JUSTIFIED" : "JUSTIFICATION_REJECTED";
      return send(response, 200, report);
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

  const HIDDEN = ["documents", "payments", "account"];
  const publicEnrollment = enrollment => Object.fromEntries(Object.entries(enrollment).filter(([key]) => !HIDDEN.includes(key)));
  return { stateOf, seedSite, handle, providerPage };
}
