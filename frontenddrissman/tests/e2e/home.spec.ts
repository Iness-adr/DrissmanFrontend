import { expect, test, type Page } from "@playwright/test";

// Accueil (photos qui défilent, auto-écoles à découvrir), liste des auto-écoles, en-tête et pied de page, avec le faux backend.
test("accueil : slogan, photos qui défilent, auto-écoles à découvrir", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Votre permis, sans détour." })).toBeVisible();

  const caption = page.getByText("Des leçons de conduite en conditions réelles");
  await expect(caption).toBeVisible();
  // Le défilé démarre une fois la page prête : on avance l'horloge jusqu'à ce qu'il réagisse.
  await expect(async () => {
    await page.clock.fastForward(7000);
    await expect(page.getByText("Des voitures d'école prêtes pour vos leçons")).toBeVisible({ timeout: 500 });
  }).toPass();

  // Pause : plus aucun défilement.
  await page.getByRole("button", { name: "Mettre le défilement en pause" }).click();
  await page.clock.fastForward(20000);
  await expect(page.getByText("Des voitures d'école prêtes pour vos leçons")).toBeVisible();
  await page.getByRole("button", { name: "Reprendre le défilement" }).click();
  await page.getByRole("button", { name: "Photo 3 sur 5" }).click();
  await expect(page.getByText("Moto, voiture, poids lourd : choisissez votre permis")).toBeVisible();

  // Aucune recherche sous l'image : seulement quelques auto-écoles.
  await expect(page.getByLabel("Ville", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByRole("link", { name: "Voir la fiche : Auto-École Horizon" }).or(page.getByRole("link", { name: /^Voir la fiche/ }).first()).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/sites\//);
});

test("accueil : le défilé ne bouge pas si le visiteur demande moins d'animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");
  await page.clock.fastForward(20000);
  await expect(page.getByText("Des leçons de conduite en conditions réelles")).toBeVisible();
});

test("en-tête : liens et boutons de la maquette, sans cloche ni icône de profil", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.getByRole("link")).toHaveText(["Auto-écoles", "Rechercher", "À propos"]);
  await expect(page.getByRole("link", { name: "Se connecter" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "S’inscrire" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Notifications/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Rechercher une auto-école" })).toHaveCount(0);
  await expect(page.getByText("Pour les auto-écoles", { exact: true }).first()).toBeVisible(); // pied de page seulement
  await expect(page.getByRole("banner").getByText("Pour les auto-écoles")).toHaveCount(0);

  await page.getByRole("link", { name: "S’inscrire" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("auto-écoles : liste, filtre par permis et par ville, onglet des offres", async ({ page }) => {
  test.slow();
  await page.goto("/auto-ecoles");
  await expect(page.getByRole("heading", { level: 1, name: "Les auto-écoles" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Auto-écoles (35)" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(page.getByRole("navigation", { name: "Pagination" }).getByRole("link", { name: "Page 6" })).toBeVisible();
  // La recherche détaillée est sur la carte : seuls la ville et le permis filtrent ici.
  await expect(page.getByLabel("Note minimale")).toHaveCount(0);

  await page.getByRole("checkbox", { name: /Permis A/ }).check();
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/permis=A/);
  await expect(page.getByRole("link", { name: /^Auto-écoles \(\d+\)$/ })).not.toHaveText("Auto-écoles (35)");

  await page.getByRole("link", { name: "Réinitialiser" }).click();
  await page.getByLabel("Ville", { exact: true }).selectOption("Douala");
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/ville=Douala/);

  await page.getByRole("link", { name: "Réinitialiser" }).click();
  await page.getByRole("link", { name: /^Offres \(\d+\)$/ }).click();
  await expect(page).toHaveURL(/onglet=offres/);
  await expect(page.getByRole("button", { name: /Comparer|Souscrire/ }).or(page.getByRole("link", { name: /Permis B/ })).first()).toBeVisible();
  await page.getByRole("link", { name: "Liste" }).click();
  await expect(page).toHaveURL(/vue=liste/);
});

/** Retient les requêtes visées jusqu'à l'appel de la fonction rendue. */
async function hold(page: Page, url: RegExp) {
  let release = () => {};
  const held = new Promise<void>(resolve => {
    release = resolve;
  });
  await page.route(url, async route => {
    await held;
    await route.continue();
  });
  return release;
}
const SCRIPTS = /\/_next\/static\/.*\.js/;

test("auto-écoles : un filtre choisi pendant une remise à zéro est conservé", async ({ page }) => {
  await page.goto("/auto-ecoles?ville=Yaound%C3%A9&permis=B");
  const city = page.getByLabel("Ville", { exact: true });
  await expect(city).toHaveValue("Yaoundé");
  await expect.poll(() => city.evaluate(node => Object.keys(node).some(key => key.startsWith("__react")))).toBe(true);
  const release = await hold(page, /_rsc=/);
  await page.getByRole("link", { name: "Réinitialiser" }).click();
  await city.selectOption("Douala");
  release();
  await expect(page).toHaveURL(/\/auto-ecoles$/);
  await expect(city).toHaveValue("Douala");
  await expect(page.getByRole("checkbox", { name: /Permis B/ })).not.toBeChecked();
});

test("carte : un filtre choisi avant la fin du chargement est appliqué", async ({ page }) => {
  const release = await hold(page, SCRIPTS);
  await page.goto("/sites", { waitUntil: "commit" });
  await page.getByLabel("Ville", { exact: true }).selectOption("Douala");
  release();
  await expect(page).toHaveURL(/ville=Douala/);
});

test("auto-écoles : un filtre choisi avant la fin du chargement est conservé", async ({ page }) => {
  const release = await hold(page, SCRIPTS);
  await page.goto("/auto-ecoles", { waitUntil: "commit" });
  const city = page.getByLabel("Ville", { exact: true });
  const permit = page.getByRole("checkbox", { name: /Permis A/ });
  await city.selectOption("Douala");
  await permit.check();
  release();
  // React prend la main sur la page : le repère qu'il pose sur ses éléments apparaît.
  await expect.poll(() => city.evaluate(node => Object.keys(node).some(key => key.startsWith("__react")))).toBe(true);
  await expect(city).toHaveValue("Douala");
  await expect(permit).toBeChecked();
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/ville=Douala&permis=A/);
});

test("fiche : présentation, rubriques, puis les offres et la souscription", async ({ page }) => {
  test.slow();
  await page.route(/tile\.openstreetmap\./, route => route.abort());
  await page.goto("/auto-ecoles");
  await page.getByRole("link", { name: "Voir la fiche : Auto-École Le Progrès" }).click();
  await expect(page.getByRole("region", { name: "À propos de nous" })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Rubriques de la fiche" });
  for (const [tab, text] of [["Équipe", "Moniteur de conduite"], ["Véhicules", "Moto école"], ["Avis", "Moniteurs patients"], ["FAQ", "Quand puis-je commencer ?"], ["Horaires et contacts", "Lundi"]] as const) {
    await tabs.getByRole("link", { name: new RegExp(`^${tab}`) }).click();
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Voir les offres" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Souscrire à une offre" }).click();
  await page.getByRole("link", { name: "Permis A", exact: true }).click();
  await expect(page.getByRole("link", { name: "Permis A – Moto (Le Progrès)" })).toBeVisible();
});

test("à propos et pied de page", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const name of ["La plateforme", "Pour les auto-écoles", "Aide"]) await expect(footer.getByRole("navigation", { name })).toBeVisible();
  await footer.getByRole("link", { name: "Questions fréquentes" }).waitFor();
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "À propos" }).click();
  await expect(page).toHaveURL(/\/a-propos/);
  await expect(page.getByRole("heading", { level: 1, name: "À propos de Drissman" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Notre mission" })).toBeVisible();
});

test("clavier : un lien permet de sauter l'en-tête", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Aller au contenu" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#contenu$/);
});

test("mobile : l'en-tête et les filtres restent utilisables", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/auto-ecoles");
  await expect(page.getByLabel("Ville", { exact: true })).toBeHidden();
  await expect(page.getByRole("article").first()).toBeInViewport();
  await page.getByRole("button", { name: "Afficher les filtres" }).click();
  await page.getByLabel("Ville", { exact: true }).selectOption("Douala");
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/ville=Douala/);

  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  const tops = await Promise.all(["Auto-écoles", "Rechercher", "À propos"].map(async name => (await nav.getByRole("link", { name }).boundingBox())!.y));
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(5);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
