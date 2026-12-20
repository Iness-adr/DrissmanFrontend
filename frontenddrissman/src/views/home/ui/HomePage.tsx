import Link from "next/link";
import { getLicenceCategories } from "@/entities/site";
import { SearchForm } from "@/features/search-sites";
import { pageStyles as styles } from "@/shared/ui";

export async function HomePage() {
  const categories = await getLicenceCategories();
  return (
    <main className={styles.page}>
      <h1>Trouvez votre auto-école au Cameroun</h1>
      <p>Comparez les offres de formation au permis de conduire des auto-écoles proches de chez vous.</p>
      <div className={styles.panel}>
        <SearchForm search={{ view: "grille", page: 0 }} categories={categories} />
      </div>
      <p>
        <Link href="/sites">Voir toutes les auto-écoles</Link>
      </p>
    </main>
  );
}
