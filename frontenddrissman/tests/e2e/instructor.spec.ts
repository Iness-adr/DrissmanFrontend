import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Espace moniteur avec le faux backend : ses séances du jour, leur déroulement et la saisie des notes.
async function signInAsInstructor(page: Page) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: "Moniteur", exact: true }).click();
  await expect(page).toHaveURL(/\/moniteur/);
}

test("démarrer une séance, la noter pendant son déroulement, puis la terminer", async ({ page }) => {
  test.slow();
  await signInAsInstructor(page);
  await expect(page.getByRole("heading", { name: "Aujourd’hui" })).toBeVisible();
  await page.getByRole("button", { name: /^Démarrer : Luc Owona/ }).click();
  await expect(page.getByRole("button", { name: /^Terminer : Luc Owona/ })).toBeVisible();

  await page.getByRole("link", { name: "Luc Owona" }).click();
  const form = page.getByRole("form", { name: "Saisie des notes" });
  await expect(form.getByRole("button", { name: "Valider l’évaluation" })).toBeEnabled();
  await form.getByLabel("Connaissance du véhicule (sur 6)").fill("9");
  await form.getByRole("button", { name: "Valider l’évaluation" }).click();
  await expect(page.getByText("Saisissez les trois notes")).toBeVisible();
  await form.getByLabel("Connaissance du véhicule (sur 6)").fill("4");
  await form.getByLabel("Circulation (sur 8)").fill("6,5");
  await form.getByLabel("Créneau (sur 6)").fill("5");
  await form.getByRole("button", { name: "Valider l’évaluation" }).click();
  await expect(page.getByText("Total : 15,5 / 20 • Seuil de 12/20 atteint")).toBeVisible();
  await page.getByRole("button", { name: /^Terminer : Luc Owona/ }).click();
  await expect(page.getByRole("button", { name: /: Luc Owona/ })).toHaveCount(0);
  await expect(page.getByText("Total : 15,5 / 20")).toBeVisible();
});

test("son site, ses permis et tous ses élèves", async ({ page }) => {
  await signInAsInstructor(page);
  const post = page.getByRole("region", { name: "Mon affectation" });
  await expect(post).toContainText("Auto-école Démo – Akwa");
  await expect(post).toContainText("Permis enseignés : B");
  await page.getByRole("link", { name: "Mes élèves" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Mes élèves" })).toBeVisible();
  for (const name of ["Awa Ndongo", "Boris Tagne", "Luc Owona", "Mireille Djomo"]) await expect(page.getByRole("region", { name })).toBeVisible();
  // Élève d'un autre moniteur du même site.
  await expect(page.getByText("Carine Moukoko")).toHaveCount(0);
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité et largeur de l'espace moniteur (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsInstructor(page);
    for (const path of ["/moniteur", "/moniteur/planning", "/moniteur/quotas", "/moniteur/disponibilites"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/moniteur-${path.split("/")[2] ?? "accueil"}-${name}.png`, fullPage: true });
    }
  });
}
