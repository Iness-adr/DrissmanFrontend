import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Espace gérant avec le faux backend (données de démonstration par connexion).
async function signInAsManager(page: Page) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Se connecter" }).last().click();
  await page.getByRole("button", { name: "Gérant", exact: true }).click();
  await expect(page).toHaveURL(/\/gerant/);
}

const alert = (page: Page) => page.locator("[role=alert]:not(#__next-route-announcer__)");

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map(violation => `${violation.id} : ${violation.nodes.map(node => node.target.join(" ")).join(" | ")}`)).toEqual([]);
}

function tomorrow(): string {
  return new Date(Date.now() + 86_400_000 + 3_600_000).toISOString().slice(0, 10);
}

/** Jour à Douala dans `days` jours, et s'il tombe un dimanche : un avertissement précède alors la planification (P-02). */
const dayIn = (days: number) => new Date(Date.now() + days * 86_400_000 + 3_600_000).toISOString().slice(0, 10);
const isSunday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() === 0;
/** Séance de départ qui occupe Paul Kamga, hors dimanche : demain jusqu'à 11 h, sinon après-demain jusqu'à 10 h. */
const BUSY = isSunday(dayIn(1)) ? { date: dayIn(2), end: "10:00", next: "11:00" } : { date: dayIn(1), end: "11:00", next: "12:00" };

test("planifier → conflit → choisir une alternative", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant/planning/nouvelle");
  const form = page.getByRole("form", { name: "Planifier une séance" });
  await expect(form.getByRole("button", { name: "Planifier la séance" })).toBeEnabled();
  await form.getByLabel("Élève").selectOption({ label: "Boris Tagne (permis B)" });
  await form.getByLabel("Moniteur").selectOption({ label: "Paul Kamga" });
  await form.getByLabel("Véhicule").selectOption({ label: "LT-001-AA" });
  await form.getByLabel("Date").fill(BUSY.date);
  await form.getByLabel("Heure de début (Douala)").fill("09:30");
  await form.getByLabel("Durée (minutes)").fill("60");
  await form.getByLabel("Point de rendez-vous").fill("Carrefour Akwa");
  await form.getByRole("button", { name: "Planifier la séance" }).click();

  await expect(alert(page)).toContainText("conflit avec le planning");
  await expect(alert(page)).toContainText("Moniteur Paul Kamga indisponible");
  // Le serveur propose le créneau qui suit la séance existante.
  await alert(page).getByRole("button", { name: new RegExp(`${BUSY.end} – ${BUSY.next}`) }).click();
  await expect(form.getByLabel("Heure de début (Douala)")).toHaveValue(BUSY.end);
  await form.getByRole("button", { name: "Planifier la séance" }).click();

  await expect(page).toHaveURL(/\/gerant\/planning\/[0-9a-f-]{36}$/);
  await expect(page.getByText(new RegExp(`${BUSY.end} – ${BUSY.next}`))).toBeVisible();

  // La confirmation reste affichée une fois la séance rechargée avec sa nouvelle heure.
  const move = page.getByRole("form", { name: "Replanifier la séance" });
  await expect(move.getByRole("button", { name: "Replanifier" })).toBeEnabled();
  await move.getByLabel("Heure de début (Douala)").fill("15:00");
  await move.getByLabel(/Motif/).fill("Pluie");
  await move.getByRole("button", { name: "Replanifier" }).click();
  await expect(page.getByText(/15:00 – 16:00/)).toBeVisible();
  await expect(page.getByText("Séance replanifiée.")).toBeVisible();
});

test("412 sur une offre et sur une séance modifiées ailleurs", async ({ page, context }) => {
  test.slow();
  await signInAsManager(page);

  await page.goto("/gerant/offres");
  await page.getByRole("link", { name: "Permis B brouillon" }).click();
  await expect(page.getByRole("button", { name: "Enregistrer les modifications" })).toBeEnabled();
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.getByRole("button", { name: "Enregistrer les modifications" })).toBeEnabled();
  await other.getByLabel("Nom de l’offre").fill("Permis B autre onglet");
  await other.getByRole("button", { name: "Enregistrer les modifications" }).click();
  await expect(other.getByRole("heading", { level: 1, name: "Permis B autre onglet" })).toBeVisible();
  await page.getByRole("button", { name: "Enregistrer les modifications" }).click();
  await expect(alert(page)).toContainText("changé");
  await alert(page).getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByLabel("Nom de l’offre")).toHaveValue("Permis B autre onglet");

  await page.goto("/gerant/planning");
  await page.getByRole("link", { name: /09:00 – 11:00/ }).click();
  const cancel = page.getByRole("form", { name: "Annuler la séance" });
  await expect(cancel.getByRole("button")).toBeEnabled();
  await other.goto(page.url());
  const move = other.getByRole("form", { name: "Replanifier la séance" });
  await expect(move.getByRole("button", { name: "Replanifier" })).toBeEnabled();
  await move.getByLabel("Heure de début (Douala)").fill("14:00");
  await move.getByLabel("Motif de la replanification").fill("Demande de l’élève");
  await move.getByRole("button", { name: "Replanifier" }).click();
  if (isSunday(dayIn(1))) await move.getByRole("button", { name: "Replanifier malgré tout" }).click();
  // Le message de confirmation disparaît au rafraîchissement : c'est le nouvel horaire qui fait foi.
  await expect(other.getByText(/14:00 – 16:00/)).toBeVisible();
  await cancel.getByLabel("Annulation à l’initiative de").selectOption("SCHOOL");
  await cancel.getByLabel("Motif de l’annulation").fill("Pluie");
  await cancel.getByRole("button", { name: "Annuler la séance" }).click();
  await expect(alert(page)).toContainText("changé");
});

test("publication d'une offre, puis activation d'une inscription", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant/offres");
  await page.getByRole("link", { name: "Permis B brouillon" }).click();
  await page.getByRole("button", { name: "Publier l’offre" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmer" }).click();
  await expect(page.getByText("Une offre publiée ne se modifie pas.")).toBeVisible();

  await page.goto("/gerant/inscriptions");
  await page.getByRole("link", { name: "Chantal Mbarga" }).click();
  // Aucun moniteur permanent sur une inscription (décision 4).
  await expect(page.getByRole("heading", { name: "Pièces" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Moniteur" })).toHaveCount(0);
  await page.getByRole("button", { name: "Valider l’inscription" }).click();
  await expect(page.getByRole("button", { name: "Valider l’inscription" })).toHaveCount(0);
});

test("véhicule : consultation, maintenance listée puis annulée", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant/flotte");
  await expect(page.getByRole("listitem", { name: "LT-001-AA" })).toContainText("Disponible");
  // Le parc est administré par le super-gérant (décision 9).
  await expect(page.getByRole("button", { name: "Ajouter le véhicule" })).toHaveCount(0);
  await page.getByRole("link", { name: "LT-001-AA" }).click();
  await expect(page.getByRole("heading", { name: "Occupation" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enregistrer le véhicule" })).toHaveCount(0);
  const off = page.getByRole("form", { name: "Déclarer une indisponibilité" });
  await expect(off.getByRole("button")).toBeEnabled();
  await off.getByLabel("Du", { exact: true }).fill(tomorrow());
  await off.getByLabel("Au", { exact: true }).fill(tomorrow());
  await off.getByLabel("Motif").fill("Vidange");
  await off.getByRole("button", { name: "Déclarer l’indisponibilité" }).click();
  await expect(page.getByText("Séances touchées, à replanifier :")).toBeVisible();
  // Relue après rechargement, puis annulée.
  await page.reload();
  await expect(page.getByText("Indisponible : Vidange")).toBeVisible();
  await page.getByRole("button", { name: /^Annuler cette indisponibilité : Vidange/ }).click();
  await expect(page.getByText("Indisponible : Vidange")).toHaveCount(0);

  await page.goto("/gerant/personnel");
  await expect(page.getByRole("button", { name: "Affecter" })).toHaveCount(0);
});

test("moniteur : le gérant lit ses plages, déclare une absence exceptionnelle, et l'annulation reste dans l'historique", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant/personnel");
  await page.getByRole("link", { name: "Disponibilités de Estelle Fouda" }).click();
  await expect(page.getByText("Lundi : 08:00 – 17:00")).toBeVisible();
  // Seul le moniteur modifie ses plages (P-01).
  await expect(page.getByRole("button", { name: "Ajouter une plage" })).toHaveCount(0);
  const off = page.getByRole("form", { name: "Déclarer une absence" });
  await expect(off.getByRole("button")).toBeEnabled();
  await off.getByLabel("Du", { exact: true }).fill(dayIn(12));
  await off.getByLabel("Au", { exact: true }).fill(dayIn(12));
  await off.getByLabel("Motif").fill("Maladie");
  await off.getByRole("button", { name: "Déclarer l’absence" }).click();
  const card = page.getByRole("article").filter({ hasText: "Motif : Maladie" });
  await expect(card).toContainText("Déclarée par Serge Etoa");
  await card.getByRole("button", { name: /^Annuler cette absence/ }).click();
  await expect(card).toContainText("Annulée par Serge Etoa");
  await expect(card.getByText("Annulé", { exact: true })).toBeVisible();
});

test("dimanche : avertissement avant de planifier, sans blocage", async ({ page }) => {
  test.slow();
  const sunday = [5, 6, 7, 8, 9, 10, 11].map(dayIn).find(isSunday)!;
  await signInAsManager(page);
  await page.goto("/gerant/planning/nouvelle");
  const form = page.getByRole("form", { name: "Planifier une séance" });
  await expect(form.getByRole("button", { name: "Planifier la séance" })).toBeEnabled();
  await form.getByLabel("Élève").selectOption({ label: "Mireille Djomo (permis B)" });
  await form.getByLabel("Moniteur").selectOption({ label: "Paul Kamga" });
  await form.getByLabel("Véhicule").selectOption({ label: "LT-001-AA" });
  await form.getByLabel("Date").fill(sunday);
  await form.getByLabel("Heure de début (Douala)").fill("09:00");
  await form.getByRole("button", { name: "Planifier la séance" }).click();
  await expect(form.getByText("Cette séance tombe un dimanche.")).toBeVisible();
  await expect(form.getByText(/en dehors des plages habituelles de l’élève/)).toBeVisible();
  await expectNoViolations(page);
  await expect(page).toHaveURL(/nouvelle/);
  await form.getByRole("button", { name: "Planifier malgré tout" }).click();
  await expect(page).toHaveURL(/\/gerant\/planning\/[0-9a-f-]{36}$/);
});

test("absences : décider une demande en voyant les séances touchées, rendre des heures avec un motif", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.getByRole("link", { name: "Demandes d’absence à décider : 1" }).click();
  const request = page.getByRole("article", { name: /^Estelle Fouda/ });
  await expect(request).toContainText("Séances touchées si vous acceptez");
  await expect(request.getByRole("link", { name: /^Carine Moukoko/ })).toBeVisible();
  await request.getByRole("button", { name: "Accepter" }).click();
  await expect(request).toContainText("Séances à réorganiser");
  await expect(request).toContainText("Acceptée par Serge Etoa");

  await page.getByRole("link", { name: "Élèves", exact: true }).click();
  const absence = page.getByRole("article", { name: /^Luc Owona/ });
  await expect(absence).toContainText("Absence signalée moins de 24 h avant");
  await expect(absence).toContainText("Heures retenues pour cette séance : 30 min");
  await absence.getByRole("button", { name: /^Voir : Justificatif/ }).click();
  await expect(page.getByRole("dialog").locator("iframe")).toBeVisible();
  await page.keyboard.press("Escape");
  await absence.getByRole("button", { name: /^Rendre les heures/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(dialog.getByText("Indiquez le motif.")).toBeVisible();
  await dialog.getByLabel("Motif").fill("Hospitalisation vérifiée");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(absence).toContainText("geste de l’auto-école, motif : Hospitalisation vérifiée");
  await expect(absence.getByRole("button", { name: /^Rendre les heures/ })).toHaveCount(0);
});

test("fiche du site : le gérant change les horaires et le téléphone", async ({ page }) => {
  await signInAsManager(page);
  await page.goto("/gerant/site");
  const form = page.getByRole("form", { name: "Modifier la fiche du site" });
  const save = form.getByRole("button", { name: "Enregistrer la fiche" });
  await expect(save).toBeEnabled();
  await expect(form.getByLabel("Nom du site")).toHaveCount(0);
  await form.getByLabel("Téléphone").fill("+237611111111");
  await form.getByLabel("Fin de la plage 1", { exact: true }).fill("07:00");
  await save.click();
  await expect(form.getByRole("alert")).toContainText("début antérieur");
  await form.getByLabel("Fin de la plage 1", { exact: true }).fill("18:30");
  await save.click();
  await expect(form.getByRole("status")).toContainText("Fiche enregistrée");
  // Un second enregistrement part de la nouvelle version.
  await form.getByLabel("Ville").fill("Douala 2");
  await save.click();
  await expect(form.getByRole("status")).toContainText("Fiche enregistrée");
  await page.reload();
  await expect(form.getByLabel("Téléphone")).toHaveValue("+237611111111");
  await expect(form.getByLabel("Fin de la plage 1", { exact: true })).toHaveValue("18:30");
});

for (const [name, size] of [["mobile", { width: 375, height: 800 }], ["bureau", { width: 1280, height: 900 }]] as const) {
  test(`accessibilité de l’espace gérant (${name})`, async ({ page }) => {
    test.slow();
    await page.setViewportSize(size);
    await signInAsManager(page);
    for (const path of ["/gerant", "/gerant/finances", "/gerant/offres", "/gerant/offres/nouvelle", "/gerant/planning", "/gerant/planning/nouvelle", "/gerant/absences", "/gerant/absences?vue=eleves", "/gerant/moniteurs/00000000-0000-4000-8100-000000000008", "/gerant/flotte", "/gerant/flotte/00000000-0000-4000-8400-000000000001", "/gerant/personnel", "/gerant/site", "/gerant/inscriptions", "/gerant/inscriptions/00000000-0000-4000-8200-000000000005"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    }
    if (process.env.CAPTURE) await page.screenshot({ path: `docs/captures/gerant-${name}.png`, fullPage: true });
  });
}

test("tableau de bord et suivi des paiements : courbe, paiements et retards", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant");
  await expect(page.getByRole("img", { name: /Encaissements nets des six derniers mois/ })).toBeVisible();
  await page.getByRole("link", { name: "Voir le suivi des paiements" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Suivi des paiements/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Liste des paiements" }).getByRole("rowheader")).toHaveCount(9);
  // Chaque paiement nomme l'élève et sa référence ; le solde se lit par élève.
  await expect(page.getByRole("row", { name: /Inès Kouam.*FAKE-000111.*Remboursement de 100\s000\sFCFA/ })).toBeVisible();
  const balances = page.getByRole("region", { name: "Liste des soldes" });
  await expect(balances.getByRole("row", { name: /Boris Tagne.*175\s000\sFCFA.*100\s000\sFCFA.*75\s000\sFCFA.*En retard/ })).toBeVisible();
  await expect(balances.getByText("Luc Owona")).toHaveCount(0);
  await page.getByRole("link", { name: "Afficher aussi les élèves soldés" }).click();
  await expect(balances.getByRole("row", { name: /Luc Owona.*Soldé/ })).toBeVisible();
  await expect(page.getByText("Impayés")).toHaveCount(0);
  const schedule = page.getByRole("region", { name: "Situation des échéances" });
  await expect(schedule.getByText(/Chantal Mbarga/)).toBeVisible();
  await expect(page.getByRole("cell", { name: "MTN Mobile Money" }).first()).toBeVisible();
  await expect(page.getByText(/12 jours de retard/)).toBeVisible();
  await page.getByRole("link", { name: "Seulement les retards" }).click();
  await expect(schedule.getByText(/Chantal Mbarga/)).toHaveCount(0);
});

test("offre : le total se calcule, l'échéancier le suit, une pièce s'ajoute à la liste de base", async ({ page }) => {
  test.slow();
  await signInAsManager(page);
  await page.goto("/gerant/offres/nouvelle");
  const save = page.getByRole("button", { name: "Enregistrer le brouillon" });
  await expect(save).toBeEnabled();
  await expect(page.getByRole("textbox", { name: /Prix total/ })).toHaveCount(0);
  await expect(page.getByLabel(/Frais d’examen inclus/)).toHaveCount(0);
  await page.getByLabel("Nom de l’offre").fill("Permis B essai");
  await page.getByLabel("Prix de la formation (XAF)").fill("250000");
  await page.getByLabel("Frais d’examen (XAF)").fill("50000");
  await expect(page.getByRole("status", { name: "Prix total" })).toHaveText(/300\s000\sFCFA/);
  await page.getByLabel("Conditions d’annulation").fill("48 h");
  await page.getByLabel("Conditions de remboursement").fill("Selon les séances");
  await page.getByLabel("Valable à partir du").fill("2027-01-01");
  await page.getByLabel("Valable jusqu’au").fill("2028-12-31");
  await page.getByRole("checkbox", { name: /^Autre pièce/ }).check();
  await page.getByLabel("Montant de l’échéance 1 (XAF)").fill("250000");
  await save.click();
  await expect(alert(page)).toContainText("égale au prix total");
  await page.getByLabel("Montant de l’échéance 1 (XAF)").fill("300000");
  await save.click();
  await expect(page).toHaveURL(/\/gerant\/offres\/[0-9a-f-]{36}$/);
  await expect(page.getByText(/Formation : 250\s000\sFCFA • Frais d’examen : 50\s000\sFCFA • Prix total : 300\s000\sFCFA/)).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /^Autre pièce/ })).toBeChecked();
});
