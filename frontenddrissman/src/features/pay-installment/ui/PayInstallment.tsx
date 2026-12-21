"use client";

import { CreditCard, Smartphone } from "lucide-react";
import { useState } from "react";
import type { Payment, PaymentMethod } from "@/shared/api";
import { formatMoney, useHydrated } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button, Field, StatusBadge } from "@/shared/ui";
import { needsPhone, normalizePhone, PAYMENT_METHODS, paymentFormSchema, safeRedirectUrl } from "../model/paymentInput";
import { canSubmit } from "../model/paymentMachine";
import { usePayment } from "../model/usePayment";
import styles from "./PayInstallment.module.css";

export type PayInstallmentProps = {
  enrollmentId: string;
  installmentId: string;
  amount: number;
  /** Paiement déjà créé pour cette échéance et encore en attente (lu par le serveur) : le suivi reprend. */
  existingPayment?: Payment;
  /** Autorise une redirection vers la boucle locale (faux fournisseur) : jamais en production réelle. */
  allowLocalRedirect?: boolean;
};

export function PayInstallment({ enrollmentId, installmentId, amount, existingPayment, allowLocalRedirect = false }: PayInstallmentProps) {
  const hydrated = useHydrated();
  const { state, submit, retry, recheck } = usePayment({ enrollmentId, installmentId, allowLocalRedirect, ...(existingPayment ? { existingPayment } : {}) });
  const [method, setMethod] = useState<PaymentMethod>("ORANGE_MONEY");
  const [phone, setPhone] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = paymentFormSchema.safeParse({ method, phone });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    setFieldError(undefined);
    const normalized = needsPhone(method) ? normalizePhone(phone) : null;
    // Le numéro n'est ni conservé ni journalisé : il part dans la requête et c'est tout.
    void submit({ method, ...(normalized ? { phone: normalized } : {}), returnUrl: `${window.location.origin}/eleve/inscriptions/${enrollmentId}?paiement=retour` });
  }

  switch (state.phase) {
    case "succeeded":
      return (
        <div className={styles.status} aria-live="polite">
          <StatusBadge status="SUCCEEDED" />
          <p>Paiement confirmé. Mise à jour de votre échéancier…</p>
        </div>
      );
    case "submitting":
    case "pending": {
      const resumeUrl = state.phase === "pending" ? safeRedirectUrl(state.redirectUrl, allowLocalRedirect) : null;
      return (
        <div className={styles.status} role="status" aria-live="polite">
          <StatusBadge status="PENDING" />
          <p>{state.phase === "submitting" ? "Envoi de votre demande de paiement…" : "Paiement en attente de confirmation. Ne fermez pas cette page ; vous pourrez aussi y revenir plus tard."}</p>
          {resumeUrl ? <a href={resumeUrl}>Reprendre le paiement sur la page du fournisseur</a> : null}
          {method !== "CARD" && state.phase === "pending" ? <p>Validez la demande sur votre téléphone (code secret Mobile Money).</p> : null}
        </div>
      );
    }
    case "unconfirmed":
      return (
        <div className={styles.status}>
          <Alert variant="warning" title="Paiement non confirmé pour l’instant">
            <p>Nous n’avons pas encore reçu de confirmation. Votre échéance reste à payer tant que le paiement n’est pas confirmé ; ne payez pas une seconde fois avant d’avoir vérifié.</p>
          </Alert>
          <Button variant="secondary" onClick={recheck} disabled={!hydrated}>
            Vérifier à nouveau
          </Button>
        </div>
      );
    case "failed":
    case "refunded":
      return (
        <div className={styles.status}>
          <StatusBadge status={state.phase === "failed" ? "FAILED" : "REFUNDED"} />
          <Alert variant="error">
            <p>{state.phase === "failed" ? "Le paiement a échoué. Aucun montant n’a été retenu pour cette échéance." : "Ce paiement a été remboursé : l’échéance reste à payer."}</p>
            {state.phase === "failed" && state.reason ? <p>Motif : {state.reason}</p> : null}
          </Alert>
          <Button variant="primary" onClick={retry} disabled={!hydrated}>
            Réessayer le paiement
          </Button>
        </div>
      );
    default:
      break;
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-label={`Payer ${formatMoney(amount)}`}>
      {state.phase === "error" ? <ApiErrorPanel error={state.error} onRetry={retry} /> : null}
      <fieldset className={styles.methods}>
        <legend>Choisissez un moyen de paiement</legend>
        {PAYMENT_METHODS.map(option => (
          <label key={option.value} className={styles.method}>
            <input type="radio" name={`method-${installmentId}`} value={option.value} checked={method === option.value} onChange={() => setMethod(option.value)} />
            {needsPhone(option.value) ? <Smartphone size={20} aria-hidden="true" focusable="false" /> : <CreditCard size={20} aria-hidden="true" focusable="false" />}
            {option.label}
          </label>
        ))}
      </fieldset>
      {needsPhone(method) ? (
        <Field label="Numéro Mobile Money" type="tel" inputMode="tel" autoComplete="tel" placeholder="6 12 34 56 78" value={phone} onChange={event => setPhone(event.target.value)} error={fieldError} required />
      ) : (
        <p>Vous serez redirigé vers la page sécurisée de votre banque.</p>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" disabled={!hydrated || !canSubmit(state)}>
          Payer {formatMoney(amount)}
        </Button>
      </div>
    </form>
  );
}
