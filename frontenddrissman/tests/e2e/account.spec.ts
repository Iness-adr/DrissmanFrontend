import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Profil, notifications et pages statiques avec le faux backend.
async function signIn(page: Page, persona = "Élève", home = /\/eleve/) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: persona, exact: true }).click();
  await expect(page).toHaveURL(home);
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

  await expect(page.getByRole("button", { name: "Enregistrer", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Mes pièces justificatives" }).getByRole("link", { name: /^Ouvrir le dossier/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Modifier", exact: true }).click();
  const form = page.getByRole("form", { name: "Mes informations" });
  await expect(form.getByRole("button", { name: "Enregistrer" })).toBeEnabled();
  await form.getByLabel(/Prénom/).fill("Ama");
  await form.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Profil enregistré.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Mes informations" }).getByText("Ama", { exact: true })).toBeVisible();

  const file = page.getByLabel("Nouvelle photo");
  await expect(file).toHaveCount(0);
  await page.getByRole("button", { name: "Changer la photo" }).click();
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
  // Ce compte technique a de quoi remplir trois pages.
  await signIn(page, "Gérant (deux sites)", /\/gerant/);
  await page.getByRole("link", { name: "Notifications, 3 non lues" }).click();
  const list = page.getByRole("list", { name: "Liste des notifications" });
  await expect(list.getByRole("listitem")).toHaveCount(10);
  await page.goto("/notifications?page=2");
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("link", { name: "Non lues (3)" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "Tout marquer comme lu" }).click();
  await expect(page.getByText("Vous avez tout lu.")).toBeVisible();
});

test("FAQ par thème et message de contact, sans connexion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Questions fréquentes" }).click();
  await page.getByText("Comment changer mon mot de passe ?").click();
  await expect(page.getByText(/géré par le service de connexion/)).toBeVisible();
  await page.getByRole("link", { name: "Paiements", exact: true }).click();
  await expect(page.getByText("Où trouver mon reçu ?")).toBeVisible();
  await page.getByRole("link", { name: "Contactez-nous" }).click();
  await expect(page.getByRole("link", { name: "contact@drissman.example" })).toBeVisible();

  const form = page.getByRole("form", { name: "Nous écrire" });
  const send = form.getByRole("button", { name: "Envoyer le message" });
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText("Indiquez votre nom.")).toBeVisible();
  await form.getByLabel("Nom complet").fill("Personne de test");
  await form.getByLabel("E-mail").fill("test@example.org");
  await form.getByLabel("Message").fill("Message de test assez long.");
  await send.click();
  await expect(form.getByRole("status")).toHaveText("Message envoyé. Merci.");
});

test("le profil exige une connexion", async ({ page }) => {
  await page.goto("/profil");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofil/);
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité du profil et des pages d'aide (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    for (const path of ["/faq", "/contact", "/login"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/commun-${path.slice(1)}-${name}.png`, fullPage: true });
    }
    await signIn(page);
    for (const path of ["/profil", "/notifications"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/commun-${path.slice(1)}-${name}.png`, fullPage: true });
    }
  });
}
