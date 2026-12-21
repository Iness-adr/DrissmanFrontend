import { expect, test } from "@playwright/test";

// Accueil (maquette 05) avec le faux backend.
test("accueil : compteurs, cartes, pagination et filtres", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /marketplace/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Auto-écoles (28)" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Offres (120)" })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(6);
  const first = page.getByRole("article").first();
  await expect(first).toContainText("Auto-École Le Progrès");
  await expect(first).toContainText("280");
  await expect(first).toContainText("Vérifiée");
  await expect(page.getByRole("navigation", { name: "Pagination" }).getByRole("link", { name: "Page 5" })).toBeVisible();

  await page.getByLabel("Ville").selectOption("Douala");
  await page.getByLabel("Établissement vérifié").uncheck();
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/ville=Douala/);
  await expect(page.getByRole("link", { name: /^Auto-écoles \(\d+\)$/ })).not.toHaveText("Auto-écoles (28)");

  await page.getByRole("link", { name: "Réinitialiser" }).click();
  await expect(page.getByRole("link", { name: "Auto-écoles (28)" })).toBeVisible();
  await page.getByRole("link", { name: "Offres (120)" }).click();
  await expect(page).toHaveURL(/onglet=offres/);
  await expect(page.getByRole("button", { name: /Comparer|Souscrire/ }).or(page.getByRole("link", { name: /Permis B/ })).first()).toBeVisible();
  await page.getByRole("link", { name: "Liste" }).click();
  await expect(page).toHaveURL(/vue=liste/);
});

test("accueil : « Voir la fiche » ouvre la fiche", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Voir la fiche : Auto-École Horizon" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Auto-École Horizon" })).toBeVisible();
});

test("accueil : note minimale et paiement échelonné sont appliqués", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Note minimale").selectOption("4.5");
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page.getByRole("link", { name: "Auto-écoles (3)" })).toBeVisible();

  await page.goto("/");
  await page.getByLabel("Paiement échelonné").check();
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page.getByRole("link", { name: "Auto-écoles (27)" })).toBeVisible();
});

test("fiche : les rubriques ont leur contenu et leurs photos", async ({ page }) => {
  await page.route(/tile\.openstreetmap\./, route => route.abort());
  await page.goto("/");
  await page.getByRole("link", { name: "Voir la fiche : Auto-École Le Progrès" }).click();
  await expect(page.getByRole("region", { name: "À propos de nous" })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Rubriques de la fiche" });
  for (const [tab, text] of [["Équipe", "Moniteur de conduite"], ["Véhicules", "Moto école"], ["Avis", "Moniteurs patients"], ["FAQ", "Quand puis-je commencer ?"], ["Horaires et contacts", "Lundi"]] as const) {
    await tabs.getByRole("link", { name: new RegExp(`^${tab}`) }).click();
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await page.getByRole("link", { name: "S’inscrire" }).click();
  await page.getByRole("link", { name: "Permis A", exact: true }).click();
  await expect(page.getByRole("link", { name: "Permis A – Moto (Le Progrès)" })).toBeVisible();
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

test("mobile : les filtres se replient et les résultats sont visibles sans les parcourir", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByLabel("Ville")).toBeHidden();
  await expect(page.getByRole("article").first()).toBeInViewport();
  await page.getByRole("button", { name: "Afficher les filtres" }).click();
  await page.getByLabel("Ville").selectOption("Douala");
  await page.getByRole("button", { name: "Appliquer les filtres" }).click();
  await expect(page).toHaveURL(/ville=Douala/);
});

test("mobile : les quatre entrées du menu tiennent sur une rangée", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  const tops = await Promise.all([nav.getByRole("link", { name: "Rechercher" }), nav.getByText("Pour les auto-écoles")].map(async item => (await item.boundingBox())!.y));
  expect(Math.abs(tops[0]! - tops[1]!)).toBeLessThan(5);
});
