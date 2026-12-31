"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel } from "../ApiErrorPanel";
import { Button } from "../Button";
import { Field } from "../Field";
import { Modal } from "../Modal";
import styles from "../page.module.css";

export type ReasonActionProps = {
  label: string;
  /** Complète le nom accessible et le titre : « Suspendre : Auto-école X ». */
  about: string;
  run: (reason: string) => Promise<unknown>;
  variant?: "primary" | "secondary" | "tertiary";
};

/** Décision qui exige un motif : bouton, fenêtre de confirmation, puis relecture de la page. */
export function ReasonAction({ label, about, run, variant = "secondary" }: ReasonActionProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [invalid, setInvalid] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    // Le contrat demande au moins trois caractères (schéma Reason).
    const problem = !reason.trim() ? "Indiquez le motif." : reason.trim().length < 3 ? "Le motif doit contenir au moins 3 caractères." : undefined;
    setInvalid(problem);
    if (problem) return;
    setPending(true);
    setError(null);
    try {
      await run(reason.trim());
      setOpen(false);
      setReason("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant={variant} disabled={!hydrated} onClick={() => setOpen(true)} aria-label={`${label} : ${about}`}>
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`${label} : ${about}`}>
        <form onSubmit={submit} noValidate className={styles.list}>
          {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
          <Field label="Motif" required value={reason} error={invalid} onChange={event => setReason(event.target.value)} />
          <div className={styles.row}>
            <Button type="submit" variant="secondary" loading={pending}>
              Confirmer
            </Button>
            <Button variant="tertiary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
