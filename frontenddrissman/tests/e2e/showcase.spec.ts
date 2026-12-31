import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Parcours visiteur avec le faux backend. CAPTURE=1 enregistre les captures.
const SITE = "00000000-0000-4000-9000-000000000001";
const OFFER = "00000000-0000-4000-b000-000000000001";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

// Les fonds de carte viennent d'OpenStreetMap : les tests ne les demandent pas.
test.beforeEach(async ({ page }) => {
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await page.route(/tile\.openstreetmap\./, route => route.fulfill({ contentType: "image/png", body: pixel }));
});

test("la carte et les filtres de la recherche", async ({ page }) => {
  await page.goto("/sites");
  const map = page.getByRole("region", { name: "Carte des auto-écoles" });
  await map.getByRole("button", { name: "Auto-École Horizon" }).click();
  await expect(page.getByRole("link", { name: "Voir Auto-École Horizon" })).toBeVisible();
  await page.getByLabel("Permis A").check();
  await expect(page).toHaveURL(/permis=A/);
  await page.getByLabel("Ordre des résultats").selectOption("price");
  await expect(page).toHaveURL(/tri=price/);
});

test("recherche → fiche → offre → comparaison", async ({ page }) => {
  test.slow();
  await page.goto("/sites");
  // Chaque filtre met l'adresse à jour dès qu'il change.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Ville").selectOption("Douala");
  await expect(page).toHaveURL(/\/sites\?ville=Douala/);
  await page.getByLabel("Quartier").selectOption("Akwa");
  await expect(page).toHaveURL(/\/sites\?ville=Douala&quartier=Akwa/);
  await expect(page.getByText("4 résultats")).toBeVisible();

  await page.getByRole("link", { name: "Auto-école Démo – Akwa" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Auto-école Démo – Akwa" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Nos agences" })).toContainText("Auto-école Démo – Bonamoussadi, Bonamoussadi, Douala");

  await page.getByRole("link", { name: "Voir les offres" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nos offres de conduite" })).toBeVisible();
  await page.getByRole("link", { name: "Permis B – Classique (Akwa)" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Permis B – Classique (Akwa)" })).toBeVisible();
  await page.getByRole("button", { name: "Comparer Permis B – Classique (Akwa)" }).click();

  await page.getByRole("link", { name: "Retour aux offres" }).click();
  await page.getByRole("button", { name: "Comparer Permis B – Accélérée (Akwa)" }).click();
  await page.getByRole("link", { name: "Ouvrir le comparateur" }).click();

  await expect(page).toHaveURL(/\/comparateur\?offre=.+&offre=.+/);
  // Seuls les critères qui changent portent le repère.
  await expect(page.getByRole("rowheader", { name: /^Prix à la souscription/ })).toContainText("Différent");
  await expect(page.getByRole("rowheader", { name: /^Permis/ })).not.toContainText("Différent");
  await expect(page.getByRole("table").getByRole("columnheader")).toHaveCount(3);
  await page.getByRole("link", { name: "Retirer Permis B – Accélérée (Akwa)" }).click();
  await expect(page.getByRole("table").getByRole("columnheader")).toHaveCount(2);
});

test("la pagination et les critères sont dans l'adresse, rendus par le serveur", async ({ page, request }) => {
  const html = await (await request.get("/sites?page=2")).text();
  expect(html).toContain("Auto-école fictive 13");
  expect(html).not.toContain("Auto-école Démo – Akwa<");

  await page.goto("/sites");
  await page.getByRole("link", { name: "Page suivante" }).click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(page.getByRole("link", { name: "Auto-école fictive 13" })).toBeVisible();
});

test("états vides, 404 et référencement", async ({ page, request, baseURL }) => {
  await page.goto("/sites?ville=Kribi");
  await expect(page.getByRole("heading", { name: "Aucune auto-école trouvée" })).toBeVisible();
  for (const path of ["/sites/inconnu", "/sites/00000000-0000-4000-9000-999999999999", "/offres/inconnu", "/nulle-part"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  await page.goto("/sites/00000000-0000-4000-9000-000000000014");
  await expect(page.getByRole("heading", { name: "Aucune offre publiée" })).toBeVisible();

  await page.goto(`/sites/${SITE}`);
  await expect(page).toHaveTitle(/Auto-école Démo – Akwa – Douala \| Drissman/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${baseURL}/sites/${SITE}`);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(data["@type"]).toBe("DrivingSchool");
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`/sites/${SITE}`);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /gerant");
});

const PAGES = [
  ["accueil", "/"],
  ["credits", "/credits"],
  ["sites", "/sites"],
  ["site", `/sites/${SITE}`],
  ["offres", `/sites/${SITE}/offres`],
  ["offre", `/offres/${OFFER}`],
  ["comparateur", `/comparateur?offre=${OFFER}&offre=00000000-0000-4000-b000-000000000002`]
] as const;

for (const [device, size] of [
  ["mobile", { width: 375, height: 812 }],
  ["bureau", { width: 1280, height: 900 }]
] as const) {
  test.describe(`vitrine (${device})`, () => {
    test.use({ viewport: size });
    for (const [name, path] of PAGES) {
      test(`${name} : accessible et sans débordement`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
        await expectAccessible(page);
        if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/vitrine-${name}-${device}.png`, fullPage: true });
      });
    }
  });
}
