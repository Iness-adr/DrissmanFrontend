"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DOCUMENT_LABELS, DOCUMENT_TYPES } from "@/entities/offer";
import { ApiError, createDocumentRequirement, toApiError, type DocumentType, type LicenceCode } from "@/shared/api";
import { doualaToIso, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, Select, pageStyles as styles } from "@/shared/ui";

const LICENCES: LicenceCode[] = ["A", "B", "C", "D"];

export type PublishDocumentListProps = {
  /** Liste en vigueur pour chaque permis : point de départ de la nouvelle. */
  current: Partial<Record<LicenceCode, DocumentType[]>>;
  /** Aujourd'hui à Douala (AAAA-MM-JJ) : une liste ne peut pas prendre effet avant. */
  today: string;
};

/** createDocumentRequirement – SEC-002. Une nouvelle version ne change pas les dossiers déjà ouverts. */
export function PublishDocumentList({ current, today }: PublishDocumentListProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [licence, setLicence] = useState<LicenceCode>("B");
  const [documents, setDocuments] = useState<DocumentType[]>(current.B ?? []);
  const [date, setDate] = useState(today);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  function choose(code: LicenceCode) {
    setLicence(code);
    setDocuments(current[code] ?? []);
    setSaved(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = documents.length === 0 ? "Choisissez au moins une pièce." : !date || date < today ? "Choisissez aujourd’hui ou une date à venir." : null;
    setProblem(invalid);
    setSaved(false);
    if (invalid) return;
    setPending(true);
    setError(null);
    try {
      await createDocumentRequirement({ path: { licenceCode: licence }, body: { documents, effectiveFrom: doualaToIso(date, "00:00") } });
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Nouvelle liste de pièces">
      {error ? <ApiErrorPanel error={error} /> : null}
      {saved ? <p role="status">Liste publiée.</p> : null}
      <Select label="Permis" value={licence} onChange={event => choose(event.target.value as LicenceCode)} options={LICENCES.map(code => ({ value: code, label: `Permis ${code}` }))} />
      <fieldset className={styles.panel}>
        <legend>Pièces exigées</legend>
        {DOCUMENT_TYPES.map(type => (
          <Checkbox key={type} label={DOCUMENT_LABELS[type]} checked={documents.includes(type)} onChange={event => setDocuments(event.target.checked ? [...documents, type] : documents.filter(item => item !== type))} />
        ))}
      </fieldset>
      <Field label="En vigueur à partir du" type="date" required min={today} value={date} onChange={event => setDate(event.target.value)} />
      {problem ? <p role="alert">{problem}</p> : null}
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Publier la liste
      </Button>
    </form>
  );
}
