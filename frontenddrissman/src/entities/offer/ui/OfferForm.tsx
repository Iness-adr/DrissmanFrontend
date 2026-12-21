"use client";

import { useState, type FormEvent } from "react";
import type { ApiError, Offer, OfferInput } from "@/shared/api";
import { formatMoney, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, Select, TextArea, pageStyles as styles } from "@/shared/ui";
import { emptyOfferValues, installmentsTotal, offerToValues, parseOffer, type OfferFormErrors, type OfferFormValues } from "../model/form";

export type OfferFormProps = {
  offer?: Offer;
  submitLabel: string;
  pending: boolean;
  error: ApiError | null;
  onSubmit: (input: OfferInput) => void;
  onRetry: () => void;
};

export function OfferForm({ offer, submitLabel, pending, error, onSubmit, onRetry }: OfferFormProps) {
  const hydrated = useHydrated();
  const [values, setValues] = useState<OfferFormValues>(() => (offer ? offerToValues(offer) : emptyOfferValues()));
  const [errors, setErrors] = useState<OfferFormErrors>({});
  const set = <Key extends keyof OfferFormValues>(key: Key, value: OfferFormValues[Key]) => setValues(current => ({ ...current, [key]: value }));
  const text = (key: Exclude<keyof OfferFormValues, "installments" | "examFeeIncluded" | "licenceCategory">) => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) => set(key, event.target.value),
    error: errors[key] ?? error?.fieldErrors[key]
  });
  const setInstallment = (index: number, field: "amount" | "days", value: string) =>
    set("installments", values.installments.map((item, position) => (position === index ? { ...item, [field]: value } : item)));

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = parseOffer(values, offer);
    setErrors(result.errors ?? {});
    if (result.input) onSubmit(result.input);
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list}>
      {error ? <ApiErrorPanel error={error} onRetry={onRetry} /> : null}
      <Field label="Nom de l’offre" required {...text("name")} />
      <Select label="Catégorie de permis" value={values.licenceCategory} onChange={event => set("licenceCategory", event.target.value as OfferFormValues["licenceCategory"])} options={["A", "B", "C", "D"].map(code => ({ value: code, label: code }))} />
      <Field label="Prix de la formation (XAF)" inputMode="numeric" required {...text("trainingPrice")} />
      <Field label="Frais d’examen (XAF)" inputMode="numeric" required {...text("examFee")} />
      <Checkbox label="Frais d’examen inclus" checked={values.examFeeIncluded} onChange={event => set("examFeeIncluded", event.target.checked)} />
      <Field label="Prix total (XAF)" inputMode="numeric" required {...text("totalPrice")} />
      <Field label="Heures de code" inputMode="decimal" required {...text("theoryHours")} />
      <Field label="Heures de conduite" inputMode="decimal" required {...text("practicalHours")} />
      <TextArea label="Services inclus" help="Un par ligne." {...text("includedServices")} />
      <TextArea label="Services non inclus" help="Un par ligne." {...text("excludedServices")} />
      <TextArea label="Conditions d’annulation" required {...text("cancellationPolicy")} />
      <Field label="Retenue pour annulation tardive (%)" inputMode="numeric" required {...text("lateDeduction")} />
      <TextArea label="Conditions de remboursement" required {...text("refundPolicy")} />
      <Field label="Valable à partir du" type="date" required {...text("validFrom")} />
      <Field label="Valable jusqu’au" type="date" required {...text("validUntil")} />
      <Field label="Nombre de places (facultatif)" inputMode="numeric" {...text("capacity")} />
      <fieldset className={styles.panel}>
        <legend>Échéancier</legend>
        {values.installments.map((item, index) => (
          <div key={index} className={styles.row}>
            <Field label={`Montant de l’échéance ${index + 1} (XAF)`} inputMode="numeric" value={item.amount} onChange={event => setInstallment(index, "amount", event.target.value)} />
            <Field label={`Délai de l’échéance ${index + 1} (jours après la soumission)`} inputMode="numeric" value={item.days} onChange={event => setInstallment(index, "days", event.target.value)} />
            {values.installments.length > 1 ? (
              <Button variant="tertiary" onClick={() => set("installments", values.installments.filter((_, position) => position !== index))}>
                Retirer l’échéance {index + 1}
              </Button>
            ) : null}
          </div>
        ))}
        <p>Total des échéances : {formatMoney(installmentsTotal(values.installments))}</p>
        <Button variant="tertiary" onClick={() => set("installments", [...values.installments, { amount: "", days: "30" }])}>
          Ajouter une échéance
        </Button>
        {errors.installments ? <p role="alert">{errors.installments}</p> : null}
      </fieldset>
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        {submitLabel}
      </Button>
    </form>
  );
}
