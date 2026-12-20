import Link from "next/link";
import { EmptyState, pageStyles as styles } from "@/shared/ui";

export function NotFoundPage() {
  return (
    <main className={styles.page}>
      <h1>Page introuvable</h1>
      <EmptyState
        title="Cette page n’existe pas ou n’est plus disponible"
        action={<Link href="/sites">Chercher une auto-école</Link>}
      />
    </main>
  );
}
