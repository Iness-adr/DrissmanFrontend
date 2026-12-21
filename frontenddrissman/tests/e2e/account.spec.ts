import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Profil, notifications et pages statiques avec le faux backend.
async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: "Élève", exact: true }).click();
  await expect(page).toHaveURL(/\/eleve/);
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

// Image PNG d'un pixel.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("profil : modification, photo refusée puis acceptée, préférences", async ({ page }) => {
  test.slow();
  await signIn(page);
  await page.getByRole("link", { name: /^Mon profil :/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mon profil" })).toBeVisible();

  const form = page.getByRole("form", { name: "Mes informations" });
  await expect(form.getByRole("button", { name: "Enregistrer" })).toBeEnabled();
  await form.getByLabel(/Prénom/).fill("Ama");
  await form.getByRole("button", { name: "Enregistrer" }).click();
  await expect(form.getByRole("status")).toContainText("Profil enregistré.");

  const file = page.getByLabel("Nouvelle photo");
  await file.setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: Buffer.from("<html>") });
  await expect(page.getByText("Ce fichier n’est pas une image JPEG ou PNG.")).toBeVisible();
  await file.setInputFiles({ name: "moi.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByRole("img", { name: "Ma photo actuelle" })).toBeVisible();

  const preferences = page.getByRole("form", { name: "Préférences de notification" });
  await preferences.getByLabel("SMS").check();
  await preferences.getByRole("button", { name: "Enregistrer les préférences" }).click();
  await expect(preferences.getByRole("status")).toContainText("Préférences enregistrées.");
  await page.reload();
  await expect(page.getByLabel("SMS")).toBeChecked();
});

test("notifications : cloche, pagination et filtre non lues", async ({ page }) => {
  test.slow();
  await signIn(page);
  await page.getByRole("link", { name: "Notifications, 3 non lues" }).click();
  const list = page.getByRole("list", { name: "Liste des notifications" });
  await expect(list.getByRole("listitem")).toHaveCount(10);
  await page.goto("/notifications?page=2");
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("link", { name: "Non lues", exact: true }).click();
  await expect(list.getByRole("listitem")).toHaveCount(3);
});

test("FAQ et contact sont publics et sans formulaire", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Questions fréquentes" }).click();
  await page.getByText("Comment changer mon mot de passe ?").click();
  await expect(page.getByText(/géré par le service de connexion/)).toBeVisible();
  await page.getByRole("link", { name: "Contactez-nous" }).click();
  await expect(page.getByRole("link", { name: "contact@drissman.example" })).toBeVisible();
  await expect(page.locator("form")).toHaveCount(0);
});

test("le profil exige une connexion", async ({ page }) => {
  await page.goto("/profil");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofil/);
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité du profil et des pages d'aide (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    for (const path of ["/faq", "/contact"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    }
    await signIn(page);
    for (const path of ["/profil", "/notifications"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    }
    if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/compte-${name}.png`, fullPage: true });
  });
}
