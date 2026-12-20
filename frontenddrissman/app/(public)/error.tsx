"use client";

import { ErrorState } from "@/shared/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <ErrorState onRetry={reset} />
    </main>
  );
}
