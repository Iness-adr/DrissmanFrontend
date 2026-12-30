import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Parcours connexion → contexte → menu, avec le faux Kernel. CAPTURE=1 enregistre les captures.
async function signIn(page: Page, persona: string, path = "/login") {
  await page.goto(path);
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: persona, exact: true }).click();
}

const menu = (page: Page, label: string) => page.getByRole("navigation", { name: `Menu ${label}` }).getByRole("link");

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

test("le gérant arrive sur son menu, change de site puis se déconnecte", async ({ page, context, baseURL }) => {
  // Parcours long : en développement, Next compile chaque route au premier appel.
  test.slow();
  await page.goto("/gerant/offres");
  await expect(page).toHaveURL(/\/login\?next=%2Fgerant%2Foffres$/);
  await signIn(page, "Gérant (deux sites)", page.url());

  await expect(page).toHaveURL(`${baseURL}/gerant/offres`);
  await expect(page.getByRole("heading", { level: 1, name: "Offres" })).toBeVisible();
  await expect(menu(page, "Gérant")).toHaveText(["Tableau de bord", "Finances", "Planning du site", "Véhicules", "Offres", "Inscriptions", "Personnel"]);

  const session = (await context.cookies()).find(cookie => cookie.name === "__Host-drissman_session");
  expect(session).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  expect(await page.evaluate(() => document.cookie)).not.toContain("drissman_session");
  expect(await page.content()).not.toContain(session!.value);

  const sites = page.getByRole("combobox", { name: "Site actif" });
  await expect(sites.getByRole("option")).toHaveText(["Auto-école Démo – Akwa", "Auto-école Démo – Bonamoussadi"]);
  await sites.selectOption({ label: "Auto-école Démo – Bonamoussadi" });
  await page.reload();
  await expect(sites.locator("option:checked")).toHaveText("Auto-école Démo – Bonamoussadi");

  // Le navigateur passe par le relais, qui ajoute lui-même le jeton.
  expect(await page.evaluate(async () => (await fetch("/api/bff/api/v1/me/context")).status)).toBe(200);
  await expectNoViolations(page);

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(`${baseURL}/`);
  await page.goto("/gerant");
  await expect(page).toHaveURL(/\/login/);
});

for (const [persona, label, entries] of [
  ["Élève", "Élève", ["Tableau de bord", "Mes inscriptions", "Mon planning", "Paiements"]],
  ["Moniteur", "Moniteur", ["Tableau de bord", "Mon planning", "Quotas des élèves"]],
  ["Super-administrateur", "Administration", ["Tableau de bord", "Auto-écoles", "Utilisateurs", "Modération", "Commissions"]]
] as const) {
  test(`menu adapté au rôle : ${persona}`, async ({ page }) => {
    await signIn(page, persona);
    await expect(menu(page, label)).toHaveText([...entries]);
  });
}

test("les pages ne peuvent pas être encadrées", async ({ request }) => {
  const headers = (await request.get("/login")).headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});

test("un écran hors phase répond 404 et un autre rôle est refusé à l'affichage", async ({ page }) => {
  await signIn(page, "Gérant et moniteur");
  await expect(page.getByRole("navigation", { name: "Autres espaces" }).getByRole("link")).toHaveText(["Espace Moniteur"]);
  expect((await page.goto("/gerant/examens"))?.status()).toBe(404);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Accès refusé" })).toBeVisible();
});

test.describe("coque sur mobile", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("le menu s'ouvre, se ferme après navigation et reste accessible", async ({ page }) => {
    await signIn(page, "Gérant (deux sites)");
    const toggle = page.getByRole("button", { name: "Menu" });
    await expect(page.getByRole("link", { name: "Véhicules", exact: true })).toBeHidden();
    await toggle.click();
    await expectNoViolations(page);
    if (process.env.CAPTURE) await page.screenshot({ path: "docs/captures/shell-mobile.png", fullPage: true });
    await page.getByRole("link", { name: "Véhicules", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Véhicules" })).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

test("capture de la coque sur bureau", async ({ page }) => {
  test.skip(!process.env.CAPTURE, "captures à la demande");
  await signIn(page, "Gérant (deux sites)");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: "docs/captures/shell-bureau.png", fullPage: true });
});
