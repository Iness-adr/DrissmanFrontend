import { describe, expect, it } from "vitest";
import { ApiError, type Payment } from "@/shared/api";
import { canSubmit, INITIAL_PAYMENT_STATE, nextPollDelay, PENDING_TIMEOUT_MS, paymentReducer, type PaymentEvent, type PaymentState } from "./paymentMachine";

const payment = (status: Payment["status"], extra: Partial<Payment> = {}): Payment => ({
  id: "p1",
  enrollmentId: "e1",
  installmentId: "i1",
  amount: { amount: 140000, currency: "XAF" },
  method: "ORANGE_MONEY",
  status,
  createdAt: "2026-12-20T10:00:00Z",
  ...extra
});

const run = (events: PaymentEvent[], from: PaymentState = INITIAL_PAYMENT_STATE) => events.reduce(paymentReducer, from);
const T0 = 1_000_000;

describe("machine d'états du paiement", () => {
  it("PENDING → SUCCEEDED : le succès ne vient que de la lecture GET", () => {
    const state = run([{ type: "submit" }, { type: "created", payment: payment("PENDING"), now: T0 }, { type: "polled", payment: payment("PENDING"), now: T0 + 2000 }, { type: "polled", payment: payment("SUCCEEDED"), now: T0 + 4000 }]);
    expect(state).toEqual({ phase: "succeeded", paymentId: "p1" });
  });

  it("PENDING → FAILED, avec le motif", () => {
    const state = run([{ type: "submit" }, { type: "created", payment: payment("PENDING"), now: T0 }, { type: "polled", payment: payment("FAILED", { failureReason: "Solde insuffisant" }), now: T0 + 2000 }]);
    expect(state).toEqual({ phase: "failed", paymentId: "p1", reason: "Solde insuffisant" });
  });

  it("n'accorde rien sur la réponse du POST, même si elle annonce SUCCEEDED", () => {
    const state = run([{ type: "submit" }, { type: "created", payment: payment("SUCCEEDED"), now: T0 }]);
    expect(state.phase).toBe("pending");
  });

  it("double clic : le second envoi est ignoré, pendant l'envoi comme pendant l'attente", () => {
    const submitting = run([{ type: "submit" }]);
    expect(paymentReducer(submitting, { type: "submit" })).toBe(submitting);
    expect(canSubmit(submitting)).toBe(false);
    const pending = paymentReducer(submitting, { type: "created", payment: payment("PENDING"), now: T0 });
    expect(paymentReducer(pending, { type: "submit" })).toBe(pending);
    expect(canSubmit(pending)).toBe(false);
  });

  it("rechargement : reprend un paiement PENDING, sans rien accorder", () => {
    const state = run([{ type: "resume", payment: payment("PENDING", { redirectUrl: "https://pay.example/x" }), now: T0 }]);
    expect(state).toEqual({ phase: "pending", paymentId: "p1", startedAt: T0, redirectUrl: "https://pay.example/x" });
  });

  it("rechargement : reprend directement un paiement déjà SUCCEEDED, FAILED ou REFUNDED (lu par GET)", () => {
    expect(run([{ type: "resume", payment: payment("SUCCEEDED"), now: T0 }]).phase).toBe("succeeded");
    expect(run([{ type: "resume", payment: payment("FAILED"), now: T0 }]).phase).toBe("failed");
    expect(run([{ type: "resume", payment: payment("REFUNDED"), now: T0 }]).phase).toBe("refunded");
  });

  it("la reprise ne remplace jamais un paiement en cours", () => {
    const pending = run([{ type: "resume", payment: payment("PENDING"), now: T0 }]);
    expect(paymentReducer(pending, { type: "resume", payment: payment("SUCCEEDED", { id: "p2" }), now: T0 })).toBe(pending);
  });

  it("ignore la lecture d'un autre paiement", () => {
    const pending = run([{ type: "resume", payment: payment("PENDING"), now: T0 }]);
    expect(paymentReducer(pending, { type: "polled", payment: payment("SUCCEEDED", { id: "autre" }), now: T0 + 1 })).toBe(pending);
  });

  it("une erreur réseau pendant le suivi ne change rien ; trop long, on cesse de conclure", () => {
    const pending = run([{ type: "resume", payment: payment("PENDING"), now: T0 }]);
    expect(paymentReducer(pending, { type: "pollFailed", now: T0 + 5000 })).toBe(pending);
    const late = paymentReducer(pending, { type: "polled", payment: payment("PENDING"), now: T0 + PENDING_TIMEOUT_MS });
    expect(late).toEqual({ phase: "unconfirmed", paymentId: "p1" });
    expect(paymentReducer(late, { type: "recheck", now: T0 + PENDING_TIMEOUT_MS + 1 }).phase).toBe("pending");
  });

  it("une réponse définitive tardive reste prise en compte", () => {
    const pending = run([{ type: "resume", payment: payment("PENDING"), now: T0 }]);
    expect(paymentReducer(pending, { type: "polled", payment: payment("SUCCEEDED"), now: T0 + PENDING_TIMEOUT_MS * 2 }).phase).toBe("succeeded");
  });

  it("échec de création : erreur affichée, nouvel essai possible", () => {
    const error = new ApiError(409, { code: "INSTALLMENT_ALREADY_PAID" });
    const state = run([{ type: "submit" }, { type: "createFailed", error }]);
    expect(state).toEqual({ phase: "error", error });
    expect(canSubmit(state)).toBe(true);
  });

  it("nouvelle tentative volontaire : seulement après un échec, un remboursement ou une erreur", () => {
    expect(run([{ type: "retry" }], { phase: "failed", paymentId: "p1" })).toEqual(INITIAL_PAYMENT_STATE);
    const success: PaymentState = { phase: "succeeded", paymentId: "p1" };
    expect(paymentReducer(success, { type: "retry" })).toBe(success);
    expect(paymentReducer(success, { type: "submit" })).toBe(success);
  });

  it("un événement hors séquence est sans effet", () => {
    expect(paymentReducer(INITIAL_PAYMENT_STATE, { type: "created", payment: payment("SUCCEEDED"), now: T0 })).toBe(INITIAL_PAYMENT_STATE);
  });

  it("délai d'interrogation : 2 s puis croissant, plafonné à 10 s", () => {
    expect([0, 1, 2, 3, 4, 5, 10].map(nextPollDelay)).toEqual([2000, 3000, 4500, 6750, 10000, 10000, 10000]);
  });
});
