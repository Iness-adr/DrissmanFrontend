"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ApiError, isTransient, toApiError, type Payment, type PaymentCreate } from "@/shared/api";
import { usePersistentIntent } from "@/shared/lib";
import { createInstallmentPayment, readPayment } from "../api/payments";
import { canSubmit, INITIAL_PAYMENT_STATE, nextPollDelay, paymentReducer, type PaymentState } from "./paymentMachine";
import { safeRedirectUrl } from "./paymentInput";

function initialState(payment: Payment | undefined): PaymentState {
  if (!payment) return INITIAL_PAYMENT_STATE;
  return paymentReducer(INITIAL_PAYMENT_STATE, { type: "resume", payment, now: Date.now() });
}

function asApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : toApiError(undefined, 0);
}

/**
 * Pilote le paiement d'une échéance : envoi avec clé d'idempotence conservée, suivi par GET /payments/{id},
 * reprise d'un paiement déjà créé. Aucun droit n'est ouvert ici : après SUCCEEDED, on recharge les données du serveur.
 */
export function usePayment(params: { enrollmentId: string; installmentId: string; existingPayment?: Payment; allowLocalRedirect?: boolean }) {
  const { enrollmentId, installmentId, existingPayment, allowLocalRedirect = false } = params;
  const router = useRouter();
  const intent = usePersistentIntent(`drissman:payment:${installmentId}`);
  const [state, dispatch] = useReducer(paymentReducer, existingPayment, initialState);
  // Garde synchrone : deux clics dans la même milliseconde n'envoient qu'une requête.
  const sending = useRef(false);
  const attempt = useRef(0);
  // Chaque lecture « toujours en attente » ne change pas l'état : ce compteur réarme le suivi.
  const [polls, setPolls] = useState(0);

  const submit = useCallback(
    async (body: Omit<PaymentCreate, "installmentId">) => {
      if (sending.current || !canSubmit(state)) return;
      sending.current = true;
      dispatch({ type: "submit" });
      try {
        const payment = await createInstallmentPayment(enrollmentId, { installmentId, ...body }, intent);
        attempt.current = 0;
        dispatch({ type: "created", payment, now: Date.now() });
        const target = body.method === "CARD" ? safeRedirectUrl(payment.redirectUrl, allowLocalRedirect) : null;
        if (target) window.location.assign(target);
      } catch (error) {
        const apiError = asApiError(error);
        // Échec définitif : l'intention est close, un nouvel essai aura une nouvelle clé. Échec transitoire : même clé.
        if (!isTransient(apiError)) intent.renew();
        dispatch({ type: "createFailed", error: apiError });
      } finally {
        sending.current = false;
      }
    },
    [allowLocalRedirect, enrollmentId, installmentId, intent, state]
  );

  const retry = useCallback(() => {
    intent.renew();
    dispatch({ type: "retry" });
  }, [intent]);

  const recheck = useCallback(() => dispatch({ type: "recheck", now: Date.now() }), []);

  const pendingId = state.phase === "pending" ? state.paymentId : null;
  useEffect(() => {
    if (!pendingId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const payment = await readPayment(pendingId, controller.signal);
        attempt.current += 1;
        dispatch({ type: "polled", payment, now: Date.now() });
        setPolls(count => count + 1);
      } catch {
        if (controller.signal.aborted) return;
        attempt.current += 1;
        dispatch({ type: "pollFailed", now: Date.now() });
        setPolls(count => count + 1);
      }
    }, nextPollDelay(attempt.current));
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [pendingId, polls]);

  const finished = state.phase === "succeeded";
  useEffect(() => {
    if (!finished) return;
    intent.clear();
    router.refresh();
  }, [finished, intent, router]);

  return { state, submit, retry, recheck };
}
