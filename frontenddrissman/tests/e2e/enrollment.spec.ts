import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Tunnel d'inscription et de paiement, de l'offre au premier versement, avec le faux backend.
const OFFER = "00000000-0000-4000-b000-000000000001";
const UNAVAILABLE_OFFER = "00000000-0000-4000-b000-000000000007";
const PAYMENT_TIMEOUT = 20_000;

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
  await expect(page.getByRole("heading", { name: "Récapitulatif de votre devis" })).toBeVisible();
  await page.getByRole("button", { name: "Créer mon dossier" }).click();
  await expect(page.getByRole("heading", { name: "Conditions de l’offre" })).toBeVisible();
  await page.getByRole("link", { name: "Continuer" }).click();
  await expect(page.getByRole("heading", { name: "Mes pièces justificatives" })).toBeVisible();
}

async function uploadAll(page: Page) {
  for (const label of ["Pièce d’identité", "Certificat médical", "Photo d’identité"]) {
    await page.getByLabel(`Déposer : ${label}`).setInputFiles({ name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") });
    await expect(page.getByText(`Remplacer : ${label}`)).toBeVisible();
  }
}

async function submitDossier(page: Page) {
  if (page.url().includes("etape=pieces")) await page.getByRole("link", { name: "Continuer" }).click();
  await page.getByRole("checkbox", { name: /j’accepte les conditions/i }).check();
  await page.getByRole("button", { name: "Soumettre mon dossier" }).click();
  await expect(page.getByRole("heading", { name: "Mon échéancier" })).toBeVisible();
}

async function fillMobileMoney(page: Page, phone: string) {
  await page.getByLabel("Numéro Mobile Money").fill(phone);
  await page.getByRole("button", { name: /^Payer/ }).click();
}

async function recorded(page: Page) {
  return (await page.evaluate(async () => (await fetch("/api/bff/api/v1/__test/requests")).json())) as { method: string; path: string; key: string | null }[];
}

test("tunnel complet : devis, dossier, pièces, soumission, paiement Mobile Money et reçu", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);

  // Avant le dépôt des pièces, on ne peut pas continuer, et la soumission reste impossible.
  await expect(page.getByRole("link", { name: "Continuer" })).toHaveCount(0);
  const draftUrl = page.url().replace("etape=pieces", "etape=soumission");
  await page.goto(draftUrl);
  await expect(page.getByRole("button", { name: "Soumettre mon dossier" })).toBeDisabled();
  // Le suivi d'un brouillon ramène dans le tunnel.
  await page.goto(`/eleve/inscriptions/${draftUrl.split("/").pop()!.split("?")[0]}`);
  await expect(page).toHaveURL(/\/souscrire\/dossier\/.*etape=pieces/);
  await uploadAll(page);
  await submitDossier(page);

  await expect(page.getByText("Versement 1")).toBeVisible();
  await fillMobileMoney(page, "6 12 34 56 78");
  // Tant que le serveur n'a pas confirmé : aucun « Payé », aucun reçu.
  await expect(page.getByText(/Paiement en attente de confirmation/)).toBeVisible();
  await expect(page.getByText(/Payé le/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Télécharger le reçu" })).toHaveCount(0);

  await expect(page.getByText(/Payé le/)).toBeVisible({ timeout: PAYMENT_TIMEOUT });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le reçu" }).click();
  expect((await download).suggestedFilename()).toMatch(/^recu-.*\.pdf$/);

  // Toute demande de paiement porte une Idempotency-Key.
  const posts = (await recorded(page)).filter(request => request.method === "POST" && request.path.includes("/payments"));
  expect(posts).toHaveLength(1);
  expect(posts.every(request => request.key !== null && request.key !== "")).toBe(true);

  await page.goto("/eleve/paiements");
  await expect(page.getByText("Versement 2")).toBeVisible();
  await expect(page.getByRole("link", { name: "Payer ou suivre mon dossier" })).toBeVisible();
});

test("double clic et rechargement : une seule demande de paiement, le suivi reprend", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);

  await page.getByLabel("Numéro Mobile Money").fill("677 12 34 56");
  await page.getByRole("button", { name: /^Payer/ }).dblclick();
  await expect(page.getByText(/Paiement en attente de confirmation/)).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Paiement en attente de confirmation/)).toBeVisible();
  await expect(page.getByText(/Payé le/)).toBeVisible({ timeout: PAYMENT_TIMEOUT });

  const posts = (await recorded(page)).filter(request => request.method === "POST" && request.path.includes("/payments"));
  expect(posts).toHaveLength(1);
});

test("paiement refusé : message, puis nouvelle tentative avec une nouvelle clé", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);

  await fillMobileMoney(page, "677 12 34 00");
  await expect(page.getByText("Le paiement a échoué.")).toBeVisible({ timeout: PAYMENT_TIMEOUT });
  await expect(page.getByText(/Payé le/)).toHaveCount(0);

  await page.getByRole("button", { name: "Réessayer le paiement" }).click();
  await fillMobileMoney(page, "677 12 34 56");
  await expect(page.getByText(/Payé le/)).toBeVisible({ timeout: PAYMENT_TIMEOUT });

  const keys = (await recorded(page)).filter(request => request.method === "POST" && request.path.includes("/payments")).map(request => request.key);
  expect(keys).toHaveLength(2);
  expect(new Set(keys).size).toBe(2);
});

test("carte bancaire : redirection vers le fournisseur, retour sans rien accorder tant que le serveur ne confirme pas", async ({ page }) => {
  test.slow();
  await signInAsStudent(page);
  await openEnrollment(page);
  await uploadAll(page);
  await submitDossier(page);

  await page.getByLabel("Carte bancaire").check();
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(page.getByRole("heading", { name: "Faux fournisseur de carte" })).toBeVisible({ timeout: PAYMENT_TIMEOUT });
  await page.getByRole("link", { name: "Refuser" }).click();
  await expect(page).toHaveURL(/paiement=retour/);
  await expect(page.getByText(/ne confirme rien en lui-même/)).toBeVisible();
  await expect(page.getByText("Le paiement a échoué.")).toBeVisible();
  await expect(page.getByText(/Payé le/)).toHaveCount(0);

  await page.getByRole("button", { name: "Réessayer le paiement" }).click();
  await page.getByLabel("Carte bancaire").check();
  await page.getByRole("button", { name: /^Payer/ }).click();
  await page.getByRole("link", { name: "Payer", exact: true }).click();
  await expect(page.getByText(/Payé le/)).toBeVisible({ timeout: PAYMENT_TIMEOUT });
});

test("offre indisponible : message en français et action proposée", async ({ page }) => {
  await signInAsStudent(page);
  await page.goto(`/souscrire/${UNAVAILABLE_OFFER}`);
  await page.getByRole("button", { name: "Obtenir mon devis" }).click();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)")).toContainText("n’est plus disponible");
  await expect(page.getByRole("link", { name: /autres offres/ })).toBeVisible();
});

test("sans connexion, le tunnel renvoie vers la connexion", async ({ page }) => {
  await page.goto(`/souscrire/${OFFER}`);
  await expect(page).toHaveURL(/\/login\?next=/);
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité du suivi de dossier (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsStudent(page);
    await openEnrollment(page);
    await uploadAll(page);
    await submitDossier(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
    if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/tunnel-${name}.png`, fullPage: true });
  });
}

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`tunnel : chaque étape est accessible et sans défilement horizontal (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsStudent(page);

    async function check(step: string) {
      // Après une navigation, le titre peut arriver après le contenu.
      await expect(page).toHaveTitle(/Souscrire/);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/tunnel-${step}-${name}.png`, fullPage: true });
    }

    await page.goto(`/souscrire/${OFFER}`);
    await page.getByRole("button", { name: "Obtenir mon devis" }).click();
    await expect(page.getByRole("heading", { name: "Récapitulatif de votre devis" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Étapes de la souscription" }).locator("[aria-current=step]")).toContainText("Devis");
    await check("devis");
    await page.getByRole("button", { name: "Créer mon dossier" }).click();
    await expect(page.getByRole("heading", { name: "Conditions de l’offre" })).toBeVisible();
    await check("cgv");
    await page.getByRole("link", { name: "Continuer" }).click();
    await uploadAll(page);
    await check("pieces");
    await page.getByRole("link", { name: "Continuer" }).click();
    await expect(page.getByRole("heading", { name: "Récapitulatif de votre souscription" })).toBeVisible();
    await check("soumission");
  });
}
