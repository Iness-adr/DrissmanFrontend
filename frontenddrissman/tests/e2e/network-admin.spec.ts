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

test("le super-gérant change un moniteur de site : révocation d'abord, puis affectation", async ({ page }) => {
  test.slow();
  await signInAs(page, "Super-gérant", /\/super-gerant/);
  await page.goto("/super-gerant/personnel");
  // Tout le réseau par défaut : une personne de chaque site.
  for (const name of ["Paul Kamga", "Marc Ewane", "Diane Atangana"]) await expect(page.getByText(name, { exact: true })).toBeVisible();
  const staff = page.getByRole("form", { name: "Affecter une personne" });
  await expect(staff.getByRole("button", { name: "Affecter" })).toBeEnabled();
  const assign = async () => {
    await staff.getByLabel("Site", { exact: true }).selectOption({ label: "Auto-école Démo – Bonamoussadi" });
    await staff.getByLabel("Rôle").selectOption({ label: "Moniteur" });
    await staff.getByLabel("B", { exact: true }).check();
    await staff.getByRole("button", { name: "Affecter" }).click();
  };
  await staff.getByLabel("Identifiant du compte").fill("00000000-0000-4000-8100-000000000007");
  await assign();
  await expect(staff.getByRole("alert")).toContainText("déjà affecté à un site");

  await page.getByRole("button", { name: "Révoquer : Paul Kamga" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Motif de la révocation").fill("Changement de site");
  await dialog.getByRole("button", { name: "Confirmer la révocation" }).click();
  await expect(page.getByRole("button", { name: "Révoquer : Paul Kamga" })).toHaveCount(0);
  await staff.getByLabel("Personne", { exact: true }).selectOption({ label: "Paul Kamga" });
  await assign();
  await expect(page.getByRole("listitem").filter({ hasText: "Paul Kamga" })).toContainText("Bonamoussadi");
});

test("le super-gérant administre la flotte et la fiche d'un site", async ({ page }) => {
  test.slow();
  await signInAs(page, "Super-gérant", /\/super-gerant/);
  await page.getByRole("link", { name: "Flotte de véhicules" }).click();
  for (const registration of ["LT-001-AA", "LT-118-DA", "CE-412-FB"]) await expect(page.getByRole("link", { name: registration })).toBeVisible();
  const add = page.getByRole("form", { name: "Ajouter un véhicule" });
  const save = add.getByRole("button", { name: "Ajouter le véhicule" });
  await expect(save).toBeEnabled();
  await add.getByLabel("Site d’affectation").selectOption({ label: "Auto-école Démo – Bastos" });
  await add.getByLabel("Immatriculation").fill("LT-001-AA");
  await add.getByLabel("B", { exact: true }).check();
  await save.click();
  await expect(add.getByRole("alert")).toContainText("immatriculation est déjà enregistrée");
  await add.getByLabel("Immatriculation").fill("CE-900-ZZ");
  await save.click();
  await expect(page.getByRole("listitem", { name: "CE-900-ZZ" })).toContainText("Bastos");

  await page.getByRole("link", { name: "CE-900-ZZ" }).click();
  const sheet = page.getByRole("form", { name: "Modifier le véhicule" });
  await expect(sheet.getByRole("button", { name: "Enregistrer le véhicule" })).toBeEnabled();
  await sheet.getByLabel("Marque").fill("Suzuki");
  await sheet.getByRole("button", { name: "Enregistrer le véhicule" }).click();
  await expect(sheet.getByRole("status")).toContainText("Véhicule enregistré");
  // La disponibilité reste au gérant.
  await expect(page.getByRole("button", { name: "Déclarer l’indisponibilité" })).toHaveCount(0);

  await page.getByRole("link", { name: "Auto-école Démo – Bastos" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Auto-école Démo – Bastos" })).toBeVisible();
  for (const text of ["Diane Atangana", "CE-900-ZZ"]) await expect(page.getByText(text)).toBeVisible();
  const site = page.getByRole("form", { name: "Modifier la fiche du site" });
  await expect(site.getByRole("button", { name: "Enregistrer la fiche" })).toBeEnabled();
  await site.getByLabel("Nom du site").fill("Auto-école Démo – Bastos centre");
  await site.getByRole("button", { name: "Enregistrer la fiche" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Auto-école Démo – Bastos centre" })).toBeVisible();
});

test("le super-administrateur publie une liste de pièces pour un permis", async ({ page }) => {
  test.slow();
  await signInAs(page, "Super-administrateur", /\/admin/);
  await page.goto("/admin/pieces");
  const permit = page.getByRole("listitem", { name: "Permis C" });
  await expect(permit).toContainText("Pièce d’identité, Certificat médical, Photo d’identité");
  const form = page.getByRole("form", { name: "Nouvelle liste de pièces" });
  await expect(form.getByRole("button", { name: "Publier la liste" })).toBeEnabled();
  await form.getByLabel("Permis", { exact: true }).selectOption("C");
  await form.getByLabel("Autre pièce").check();
  await form.getByRole("button", { name: "Publier la liste" }).click();
  await expect(form.getByText("Liste publiée.")).toBeVisible();
  await expect(permit).toContainText("Autre pièce");
  await expect(page.getByRole("listitem", { name: "Permis B" })).not.toContainText("Autre pièce");
  await form.getByLabel("En vigueur à partir du").fill("2020-01-01");
  await form.getByRole("button", { name: "Publier la liste" }).click();
  await expect(form.getByRole("alert")).toHaveText("Choisissez aujourd’hui ou une date à venir.");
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
  ["super-gerant", "Super-gérant", /\/super-gerant/, ["/super-gerant", "/super-gerant/sites", "/super-gerant/sites/00000000-0000-4000-9000-000000000001", "/super-gerant/personnel", "/super-gerant/flotte", "/super-gerant/flotte/00000000-0000-4000-8400-000000000001"]],
  ["admin", "Super-administrateur", /\/admin/, ["/admin", "/admin/auto-ecoles", "/admin/roles", "/admin/moderation", "/admin/commissions", "/admin/pieces"]]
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
