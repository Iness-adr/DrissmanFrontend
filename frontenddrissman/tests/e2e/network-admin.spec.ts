import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Espaces super-gérant et super-administrateur avec le faux backend.
async function signInAs(page: Page, persona: string, home: RegExp) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: persona, exact: true }).click();
  await expect(page).toHaveURL(home);
}

async function confirm(page: Page, action: RegExp) {
  await page.getByRole("button", { name: action }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(dialog.getByText("Indiquez le motif.")).toBeVisible();
  await dialog.getByLabel("Motif").fill("Motif de test");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(dialog).toBeHidden();
}

test("le super-gérant voit son réseau, ajoute un site et affecte un gérant", async ({ page }) => {
  test.slow();
  await signInAs(page, "Super-gérant", /\/super-gerant/);
  await expect(page.getByRole("heading", { name: "Sites les plus actifs" })).toBeVisible();
  await expect(page.getByText("Yaoundé")).toBeVisible();

  await page.goto("/super-gerant/sites");
  const form = page.getByRole("form", { name: "Ajouter un site" });
  await expect(form.getByRole("button", { name: "Ajouter le site" })).toBeEnabled();
  await form.getByLabel("Nom du site").fill("Site Essos");
  await form.getByLabel("Adresse").fill("Rue fictive");
  await form.getByLabel("Ville").fill("Yaoundé");
  await form.getByLabel("Téléphone").fill("+237600000000");
  await form.getByLabel("B", { exact: true }).check();
  await form.getByRole("button", { name: "Ajouter le site" }).click();
  await expect(page.getByText("Site ajouté.")).toBeVisible();
  await expect(page.getByRole("strong").filter({ hasText: "Site Essos" })).toBeVisible();

  await page.goto("/super-gerant/personnel");
  const staff = page.getByRole("form", { name: "Affecter une personne" });
  await expect(staff.getByRole("button", { name: "Affecter" })).toBeEnabled();
  await staff.getByLabel("Identifiant du compte").fill("22222222-0000-4000-8000-000000000002");
  await staff.getByRole("button", { name: "Affecter" }).click();
  await expect(page.getByText("Nouveau membre", { exact: true })).toBeVisible();
});

test("le super-administrateur instruit une demande, modère et fixe un barème", async ({ page }) => {
  test.slow();
  await signInAs(page, "Super-administrateur", /\/admin/);
  await page.getByRole("link", { name: "Auto-écoles actives" }).click();
  await expect(page.getByRole("link", { name: /^Actives \(/ })).toHaveAttribute("aria-current", "page");
  await page.goto("/admin");
  await expect(page.getByText("Inscriptions actives")).toHaveCount(0);
  await page.getByRole("link", { name: "Voir : Auto-école Les Palmiers" }).click();
  await page.getByRole("button", { name: "Voir : Agrément ministériel" }).click();
  await expect(page.getByRole("link", { name: "Télécharger" })).toBeVisible();
  await page.keyboard.press("Escape");
  await confirm(page, /^Approuver/);
  await expect(page.getByRole("button", { name: /^Suspendre/ })).toBeVisible();

  await page.goto("/admin/moderation");
  await confirm(page, /^Masquer/);
  await expect(page.getByText("Aucun avis signalé.")).toBeVisible();

  await page.goto("/admin/commissions");
  const form = page.getByRole("form", { name: "Nouveau barème" });
  await expect(form.getByRole("button", { name: "Enregistrer le barème" })).toBeEnabled();
  await form.getByLabel("Taux (%)").fill("6,5");
  await form.getByLabel("En vigueur à partir du").fill(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  await form.getByRole("button", { name: "Enregistrer le barème" }).click();
  await expect(page.getByText("6,5 %")).toBeVisible();
});

const SPACES = [
  ["super-gerant", "Super-gérant", /\/super-gerant/, ["/super-gerant", "/super-gerant/sites", "/super-gerant/personnel"]],
  ["admin", "Super-administrateur", /\/admin/, ["/admin", "/admin/auto-ecoles", "/admin/roles", "/admin/moderation", "/admin/commissions"]]
] as const;

for (const [device, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  for (const [name, persona, home, paths] of SPACES) {
    test(`accessibilité et largeur : ${name} (${device})`, async ({ page }) => {
      test.slow();
      await page.setViewportSize(size);
      await signInAs(page, persona, home);
      for (const path of paths) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect(results.violations.map(violation => `${path} ${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
        if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/${name}-${path.split("/")[2] ?? "accueil"}-${device}.png`, fullPage: true });
      }
    });
  }
}
