"use client";

import { useCallback } from "react";
import { ApiError, idempotencyHeaders, isTransient, requestInstructorAbsence, type UnavailabilityCreate } from "@/shared/api";
import { usePersistentIntent } from "@/shared/lib";
import { PeriodForm } from "./PeriodForm";

/** Demande d'absence du moniteur : elle attend la décision du gérant (P-14). */
export function RequestAbsence() {
  const intent = usePersistentIntent("drissman:absence-request");
  const send = useCallback(
    async (body: UnavailabilityCreate) => {
      try {
        // maquette-only : absent du contrat officiel
        await requestInstructorAbsence({ body, headers: idempotencyHeaders(intent) });
        intent.clear();
      } catch (error) {
        // Après un refus, une nouvelle saisie est une nouvelle demande ; après une coupure, c'est la même.
        if (error instanceof ApiError && !isTransient(error)) intent.renew();
        throw error;
      }
    },
    [intent]
  );
  return <PeriodForm label="Demander une absence" submitLabel="Envoyer la demande" doneLabel="Demande envoyée au gérant." send={send} />;
}
