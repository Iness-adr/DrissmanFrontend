import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// File de traitement du secrétariat avec le faux backend (données de démonstration par connexion).
async function signInAsSecretary(page: Page) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: "Secrétaire", exact: true }).click();
  await expect(page).toHaveURL(/\/secretaire/);
}

async function openDossier(page: Page, name: string) {
  await page.goto("/secretaire/dossiers");
  await page.getByRole("link", { name: `Voir le dossier de ${name}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Dossier de ${name}` })).toBeVisible();
}

const piece = (page: Page, label: string) => page.getByRole("listitem", { name: label });
const alert = (page: Page) => page.locator("[role=alert]:not(#__next-route-announcer__)");

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

test("pièce rejetée → dossier incomplet", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await openDossier(page, "Fabrice Nlend");

  // Aucun « Valider » global : la décision se prend pièce par pièce, puis sur le dossier.
  await expect(page.getByRole("button", { name: "Valider", exact: true })).toHaveCount(0);

  const photo = piece(page, "Photo d’identité");
  await photo.getByRole("button", { name: "Rejeter la pièce : Photo d’identité" }).click();
  await photo.getByRole("button", { name: "Confirmer le rejet" }).click();
  await expect(photo.getByText(/Indiquez le motif du rejet/)).toBeVisible();
  await photo.getByLabel("Motif du rejet").fill("Photo floue");
  await photo.getByRole("button", { name: "Confirmer le rejet" }).click();
  await expect(photo.getByText("Motif du rejet : Photo floue")).toBeVisible();
  await expect(photo.getByText("Refusé")).toBeVisible();

  await page.getByRole("button", { name: "Déclarer le dossier incomplet" }).click();
  await expect(page.getByText("Indiquez ce qui manque : l’élève le verra.")).toBeVisible();
  await page.getByLabel(/^Motif \(obligatoire/).fill("Nouvelle photo demandée");
  await page.getByRole("button", { name: "Déclarer le dossier incomplet" }).click();
  await expect(page.getByText("Incomplet", { exact: true })).toBeVisible();
  await expect(page.getByText("Nouvelle photo demandée")).toBeVisible();

  await page.goto("/secretaire/dossiers?fileStatus=INCOMPLETE");
  await expect(page.getByRole("rowheader")).toHaveText(["Fabrice Nlend", "Hervé Simo"]);
});

test("dossier complet refusé tant qu'une pièce n'est pas validée, accepté ensuite", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await openDossier(page, "Grâce Abena");
  await page.getByRole("button", { name: "Déclarer le dossier complet" }).click();
  await expect(alert(page)).toContainText("Toutes les pièces doivent être validées");

  for (const label of ["Pièce d’identité", "Certificat médical", "Photo d’identité"]) {
    await piece(page, label).getByRole("button", { name: `Valider la pièce : ${label}` }).click();
    await expect(piece(page, label).getByText("Valide", { exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Déclarer le dossier complet" }).click();
  await expect(page.getByText("Aucune décision n’est attendue")).toBeVisible();
});

test("la pièce s'ouvre dans la visionneuse, à travers le BFF", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await openDossier(page, "Fabrice Nlend");
  await piece(page, "Pièce d’identité").getByRole("button", { name: "Voir : Pièce d’identité" }).click();
  const dialog = page.getByRole("dialog", { name: "Pièce d’identité" });
  await expect(dialog.locator("iframe")).toHaveAttribute("src", /^blob:/);
  await expect(dialog.getByRole("link", { name: "Télécharger" })).toBeVisible();
});

test("compteurs, filtres et traitement d'un justificatif", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await page.goto("/secretaire");
  await expect(page.getByRole("link", { name: "Tous les dossiers : 12" })).toBeVisible();

  await page.goto("/secretaire/dossiers");
  await page.getByLabel("État du dossier").selectOption("COMPLETE");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL(/fileStatus=COMPLETE/);
  await expect(page.getByRole("rowheader")).toHaveText(["Didier Fokou", "Chantal Mbarga", "Carine Moukoko", "Awa Ndongo", "Mireille Djomo", "Luc Owona", "Boris Tagne"]);

  await page.goto("/secretaire/justificatifs");
  const item = page.getByRole("listitem", { name: /^Luc Owona/ });
  await item.getByRole("button", { name: "Accepter" }).click();
  await expect(item.getByText("Indiquez le motif de votre décision.")).toBeVisible();
  await item.getByLabel("Motif de la décision").fill("Certificat conforme");
  await item.getByRole("button", { name: "Accepter" }).click();
  await expect(page.getByText("Aucun justificatif")).toBeVisible();
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité du secrétariat (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsSecretary(page);
    await page.goto("/secretaire");
    await expect(page.getByRole("heading", { name: "Dossiers d’inscription" })).toBeVisible();
    await expectNoViolations(page);
    await page.goto("/secretaire/dossiers");
    await expectNoViolations(page);
    await openDossier(page, "Fabrice Nlend");
    await expectNoViolations(page);
    await page.goto("/secretaire/justificatifs");
    await expectNoViolations(page);
    if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/secretariat-${name}.png`, fullPage: true });
  });
}

test("ancienneté, dossier en attente puis en cours d'examen, pièce expirée signalée", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await page.goto("/secretaire/dossiers");
  await page.getByLabel("Ancienneté").selectOption("anciens");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page).toHaveURL(/tri=anciens/);
  await expect(page.getByRole("rowheader").first()).toHaveText("Boris Tagne");
  await expect(page.getByRole("row", { name: /Joël Ateba/ })).toContainText("Pas encore soumis");

  // Un brouillon n'est pas « en attente » du secrétariat.
  await page.getByRole("link", { name: /^En attente \(1\)/ }).click();
  await expect(page.getByRole("rowheader")).toHaveText(["Grâce Abena"]);
  await page.getByRole("link", { name: "Vérifier le dossier de Grâce Abena" }).click();
  await expect(page.getByText("En cours d'examen", { exact: true })).toHaveCount(0);
  await piece(page, "Photo d’identité").getByRole("button", { name: "Valider la pièce : Photo d’identité" }).click();
  await expect(page.getByText("En cours d'examen", { exact: true })).toBeVisible();

  await openDossier(page, "Hervé Simo");
  await expect(page.getByText("Certificat médical : le dossier ne peut pas être déclaré complet.", { exact: false })).toBeVisible();
  await expect(piece(page, "Certificat médical").getByText(/^Expirée depuis le/)).toBeVisible();
});

test("recherche par nom et onglets avec compteurs", async ({ page }) => {
  test.slow();
  await signInAsSecretary(page);
  await page.goto("/secretaire/dossiers");
  const tabs = page.getByRole("navigation", { name: "Dossiers par état" });
  await expect(tabs.getByRole("link", { name: "Tous (12)" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("searchbox", { name: "Rechercher un dossier" }).fill("abena");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page.getByRole("rowheader")).toHaveText(["Grâce Abena"]);
  await expect(tabs.getByRole("link", { name: "Tous (1)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Vérifier le dossier de Grâce Abena" })).toBeVisible();
});

for (const [name, width] of [["mobile", 375], ["bureau", 1280]] as const) {
  test(`les actions des dossiers sont visibles sans défiler (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 800 });
    await signInAsSecretary(page);
    await page.goto("/secretaire/dossiers");
    const box = (await page.getByRole("link", { name: "Vérifier le dossier de Fabrice Nlend" }).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  });
}
