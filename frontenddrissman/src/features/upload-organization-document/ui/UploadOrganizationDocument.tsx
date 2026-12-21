"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, toApiError, uploadOrganizationDocument } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, FileUpload } from "@/shared/ui";

const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;

/** uploadOrganizationDocument – AE-002 : une pièce d'agrément, sous son libellé. */
export function UploadOrganizationDocument({ organizationId, label }: { organizationId: string; label: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [round, setRound] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(file: File) {
    setSending(true);
    setError(null);
    try {
      await uploadOrganizationDocument({ path: { organizationId }, body: { file, label } });
      setRound(value => value + 1);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} /> : null}
      <FileUpload key={round} label={label} accept={ACCEPT} maxSizeBytes={MAX_BYTES} disabled={!hydrated || sending} onChange={files => (files[0] ? void send(files[0]) : undefined)} />
    </div>
  );
}
