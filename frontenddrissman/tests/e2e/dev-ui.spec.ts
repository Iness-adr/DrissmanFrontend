import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Contrôle automatique d'accessibilité de la galerie /dev/ui (règles WCAG 2.x A et AA, dont les contrastes).
// Avec CAPTURE=1, le test enregistre aussi les captures d'écran de docs/captures/.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const VIEWPORTS = [
  { name: "mobile", size: { width: 375, height: 812 } },
  { name: "bureau", size: { width: 1280, height: 900 } }
] as const;

async function openGallery(page: Page) {
  await page.goto("/dev/ui");
  await expect(page.getByRole("heading", { level: 1, name: "Composants Drissman" })).toBeVisible();
  // Attend l'hydratation : un clic sur un onglet doit changer le panneau affiché.
  await page.getByRole("tab", { name: "Paiements" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Échéancier et reçus.");
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map(violation => `${violation.id} (${violation.impact}) : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`);
  expect(summary).toEqual([]);
}

for (const { name, size } of VIEWPORTS) {
  test.describe(`galerie /dev/ui (${name})`, () => {
    test.use({ viewport: size });

    test("n'a aucune violation d'accessibilité", async ({ page }) => {
      await openGallery(page);
      await expectNoViolations(page);
      if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/ui-${name}.png`, fullPage: true });
    });

    test("reste accessible avec la fenêtre modale ouverte", async ({ page }) => {
      await openGallery(page);
      await page.getByRole("button", { name: "Ouvrir la fenêtre" }).click();
      const dialog = page.getByRole("dialog", { name: "Confirmer le paiement" });
      await expect(dialog).toBeVisible();
      await expectNoViolations(page);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("button", { name: "Ouvrir la fenêtre" })).toBeFocused();
    });

    test("reste accessible avec une notification affichée", async ({ page }) => {
      await openGallery(page);
      await page.getByRole("button", { name: "Erreur", exact: true }).click();
      await expect(page.getByRole("alert").filter({ hasText: "Le paiement a échoué" })).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test("le focus clavier est visible", async ({ page }) => {
  await openGallery(page);
  await page.getByRole("button", { name: "Valider l'inscription" }).focus();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
});

test("le tableau se trie et se pagine au clavier", async ({ page }) => {
  await openGallery(page);
  const sortButton = page.getByRole("button", { name: "Élève" });
  await sortButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("columnheader", { name: "Élève" })).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("button", { name: "Page suivante" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("11–20 sur 23")).toBeVisible();
});
