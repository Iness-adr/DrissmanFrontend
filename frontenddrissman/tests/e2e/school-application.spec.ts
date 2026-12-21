import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Inscription d'une auto-école : forfait, connexion, informations, pièce d'agrément, suivi.
async function check(page: Page, name: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${name} ${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/inscription-ecole-${name}.png`, fullPage: true });
}

for (const [device, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`une auto-école dépose sa demande et la suit (${device})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await page.goto("/inscription-auto-ecole");
    await expect(page.getByRole("heading", { name: "Choisissez votre forfait" })).toBeVisible();
    await check(page, `forfait-${device}`);
    await page.getByRole("link", { name: "Choisir le forfait Pro" }).click();

    // La demande exige un compte : retour sur la même étape après la connexion.
    await expect(page).toHaveURL(/\/login/);
    await page.getByRole("link", { name: "Se connecter" }).last().click();
    await page.getByRole("button", { name: "Élève", exact: true }).click();
    await expect(page).toHaveURL(/inscription-auto-ecole\/forfait\/PRO/);
    await expect(page).toHaveTitle(/auto-école/);

    const form = page.getByRole("form", { name: "Informations de l’auto-école" });
    const next = form.getByRole("button", { name: "Continuer" });
    await expect(next).toBeEnabled();
    await next.click();
    await expect(page.getByText("Indiquez la raison sociale.")).toBeVisible();
    await form.getByLabel("Raison sociale").fill("Auto-école du Test SARL");
    await form.getByLabel("Numéro d’agrément").fill("AGR-TEST");
    await form.getByLabel("Adresse").fill("Rue fictive");
    await form.getByLabel("Ville").fill("Douala");
    await form.getByLabel("Téléphone").fill("+237600000000");
    await form.getByLabel("E-mail").fill("test@example.org");
    await expect(page.getByText("Indiquez la raison sociale.")).toBeHidden();
    await check(page, `informations-${device}`);
    await next.click();

    await expect(page.getByRole("heading", { name: "Documents de Auto-école du Test SARL" })).toBeVisible();
    const file = page.getByLabel("Agrément", { exact: true });
    await expect(file).toBeEnabled();
    await file.setInputFiles({ name: "agrement.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
    await expect(page.getByText("Agrément : agrement.pdf")).toBeVisible();
    await check(page, `documents-${device}`);
    await page.getByRole("link", { name: "Terminer ma demande" }).click();

    await expect(page.getByRole("heading", { name: "Demande envoyée avec succès !" })).toBeVisible();
    await expect(page.getByText("En attente", { exact: true })).toBeVisible();
    await check(page, `confirmation-${device}`);
  });
}
