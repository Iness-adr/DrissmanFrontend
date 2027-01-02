import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Espace élève (MVP) avec le faux backend : dossier incomplet, tableau de bord, planning, absence, paiements.
const OFFER = "00000000-0000-4000-b000-000000000001";
const FORBIDDEN = /\b(résultats? d.examen|avis)\b/i;

async function signInAsStudent(page: Page) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: "Nouvel élève", exact: true }).click();
  await expect(page).toHaveURL(/\/eleve/);
}

async function openEnrollment(page: Page) {
  await page.goto(`/offres/${OFFER}`);
  await page.getByRole("link", { name: "Souscrire cette offre" }).click();
  await page.getByRole("button", { name: "Obtenir mon devis" }).click();
  await page.getByRole("button", { name: "Créer mon dossier" }).click();
  await expect(page.getByRole("heading", { name: "Conditions de l’offre" })).toBeVisible();
  await page.getByRole("link", { name: "Continuer" }).click();
  await expect(page.getByRole("heading", { name: "Mes pièces justificatives" })).toBeVisible();
}

const pdf = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") });

async function upload(page: Page, label: string, name = "piece.pdf", replacing = false) {
  await page.getByLabel(`${replacing ? "Remplacer" : "Déposer"} : ${label}`).setInputFiles(pdf(name));
  await expect(page.getByText(`Remplacer : ${label}`)).toBeVisible();
}

async function uploadAll(page: Page) {
  for (const label of ["Pièce d’identité", "Certificat médical", "Photo d’identité"]) await upload(page, label);
}

async function submitDossier(page: Page) {
  if (page.url().includes("etape=pieces")) await page.getByRole("link", { name: "Continuer" }).click();
  await page.getByRole("checkbox", { name: /j’accepte les conditions/i }).check();
  await page.getByRole("button", { name: "Soumettre mon dossier" }).click();
  await expect(page.getByRole("heading", { name: "Mon échéancier" })).toBeVisible();
}

/** Active l'inscription et crée deux séances : le faux backend n'a pas d'écran de gérant. */
async function activate(page: Page) {
  const id = page.url().split("/").pop()!.split("?")[0]!;
  const status = await page.evaluate(async enrollmentId => (await fetch(`/api/bff/api/v1/enrollments/${enrollmentId}/__test-activate`, { method: "POST" })).status, id);
  expect(status).toBe(200);
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

test("états vides : aucune inscription, aucune séance, aucun paiement, menu limité au MVP", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await page.goto("/eleve");
  await expect(page.getByText("Aucune inscription pour le moment")).toBeVisible();
  await page.goto("/eleve/planning");
  await expect(page.getByText("Aucune séance planifiée")).toBeVisible();
  await page.goto("/eleve/paiements");
  await expect(page.getByText("Aucun paiement à afficher")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menu Élève" }).getByRole("link")).toHaveText(["Tableau de bord", "Mes inscriptions", "Mon planning", "Mes disponibilités", "Paiements"]);
  for (const hidden of ["/eleve/theorie", "/eleve/pratique", "/eleve/resultats"]) expect((await page.goto(hidden))?.status()).toBe(404);
});

test("dossier incomplet → remplacement d'une pièce rejetée → soumission", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await upload(page, "Pièce d’identité");
  await upload(page, "Certificat médical");
  await upload(page, "Photo d’identité", "refuse-photo.pdf");

  await expect(page.getByText("Motif du refus : Document illisible.")).toBeVisible();
  await expect(page.getByText("Refusé")).toBeVisible();
  // Une pièce rejetée empêche de continuer.
  await expect(page.getByRole("link", { name: "Continuer" })).toHaveCount(0);

  await upload(page, "Photo d’identité", "photo-nette.pdf", true);
  await expect(page.getByText("Motif du refus")).toHaveCount(0);
  await page.getByRole("link", { name: "Continuer" }).click();
  await expect(page.getByRole("button", { name: "Soumettre mon dossier" })).toBeDisabled(); // case non cochée
  await submitDossier(page);
  await expect(page.getByText("Soumis", { exact: true })).toBeVisible();
});

test("tableau de bord : minutes, prochaine séance, échéancier ; rien de hors MVP", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);

  const enrollmentUrl = page.url();
  // Avant l'activation : pas de minutes, dit en toutes lettres.
  await page.goto("/eleve");
  await expect(page.getByText("Minutes disponibles après l’activation")).toBeVisible();
  await expect(page.getByText("Aucune séance planifiée")).toBeVisible();

  await page.goto(enrollmentUrl);
  await activate(page);
  await page.goto("/eleve");
  await expect(page.getByRole("region", { name: "Ma progression" })).toContainText("restantes sur");
  await expect(page.getByRole("region", { name: "Prochaine séance" })).toContainText("Moniteur : M. Tchinda");
  await expect(page.getByRole("region", { name: "Mon échéancier" })).toContainText("Reste à payer");
  await expect(page.getByRole("region", { name: "Mon contrat" })).toBeVisible();

  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(FORBIDDEN);
});

test("planning en lecture seule, signalement d'absence et dépôt du justificatif", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);
  await activate(page);

  await page.goto("/eleve/planning");
  await expect(page.getByRole("button", { name: /réserver|planifier/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /\d{2}\/\d{2}\/\d{4}/ })).toHaveCount(2);
  await page.getByRole("link", { name: /\d{2}\/\d{2}\/\d{4}/ }).first().click();

  await page.getByLabel("Motif de l’absence").fill("Rendez-vous médical");
  await page.getByRole("button", { name: "Signaler mon absence" }).click();
  await expect(page.getByText("Votre absence est enregistrée.")).toBeVisible();
  // Retenue de l'offre (50 %), rendue au dépôt du justificatif : l'élève a prévenu plus de 24 h avant.
  await expect(page.getByText("Heures retenues pour cette séance : 1 h")).toBeVisible();
  await expect(page.getByText(/Heures rendues/)).toHaveCount(0);

  await page.getByLabel("Justificatif d’absence").setInputFiles(pdf("certificat.pdf"));
  await expect(page.getByText(/Justificatif envoyé/)).toBeVisible();

  // Le signalement est relu sur le serveur, la séance est annulée.
  await page.reload();
  await expect(page.getByText("Annulé")).toBeVisible();
  await expect(page.getByText("Absence signalée au moins 24 h avant")).toBeVisible();
  await expect(page.getByText(/Heures rendues le .* : 1 h \(justificatif déposé\)/)).toBeVisible();
  await expectNoViolations(page);
});

test("paiements : solde, échéancier, historique et reçu", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);
  await page.getByLabel("Numéro Mobile Money").fill("612345678");
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(page.getByText(/Payé le/)).toBeVisible({ timeout: 20_000 });

  await page.goto("/eleve/paiements");
  await expect(page.getByRole("heading", { name: /Solde/ })).toBeVisible();
  await expect(page.getByText("Partiellement soldé")).toBeVisible();
  const history = page.getByRole("table", { name: "Historique des paiements" });
  await expect(history.getByRole("row")).toHaveCount(2);
  await expect(history).toContainText("Orange Money");
  const download = page.waitForEvent("download");
  await history.getByRole("button", { name: "Télécharger le reçu" }).click();
  expect((await download).suggestedFilename()).toMatch(/^recu-/);
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité du tableau de bord (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsStudent(page);
    await openEnrollment(page);
    await uploadAll(page);
    await submitDossier(page);
    await activate(page);
    await page.goto("/eleve");
    await expect(page.getByRole("region", { name: "Ma progression" })).toBeVisible();
    await expectNoViolations(page);
    await page.goto("/eleve/disponibilites");
    await expect(page.getByRole("button", { name: "Ajouter une plage" })).toBeEnabled();
    await expectNoViolations(page);
    await page.goto("/eleve/planning");
    await expectNoViolations(page);
    if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/espace-eleve-${name}.png`, fullPage: true });
  });
}
