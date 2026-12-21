"use client";

import Link from "next/link";
import { ErrorState, pageStyles as styles } from "@/shared/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={styles.page}>
      <h1>Page momentanément indisponible</h1>
      <ErrorState onRetry={reset} />
      <p>
        <Link href="/">Retour à l’accueil</Link>
      </p>
    </main>
  );
}
