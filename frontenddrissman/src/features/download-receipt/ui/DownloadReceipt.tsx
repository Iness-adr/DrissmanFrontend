"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { ApiError, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";
import { fetchReceipt } from "../api/receipt";

/** Télécharge le reçu : l'erreur éventuelle s'affiche ici, au lieu d'ouvrir une page d'erreur technique. */
export function DownloadReceipt({ paymentId }: { paymentId: string }) {
  const hydrated = useHydrated();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function onClick() {
    setLoading(true);
    setError(null);
    try {
      const blob = await fetchReceipt(paymentId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `recu-${paymentId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button variant="tertiary" onClick={() => void onClick()} loading={loading} disabled={!hydrated}>
        <Download size={18} aria-hidden="true" focusable="false" />
        Télécharger le reçu
      </Button>
      {error ? <ApiErrorPanel error={error} onRetry={() => void onClick()} /> : null}
    </div>
  );
}
