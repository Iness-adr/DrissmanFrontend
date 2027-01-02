import { expect, test, type Browser, type Page } from "@playwright/test";

// Parcours entre profils : chacun a son navigateur, tous lisent les mêmes données.
// Le cookie posé sur le faux Kernel nomme un monde propre au test (voir scripts/fake-store.mjs).
async function openProfiles(browser: Browser, ...personas: string[]) {
  const world = crypto.randomUUID();
  const pages: Page[] = [];
  for (const persona of personas) {
    const context = await browser.newContext();
    await context.addCookies([{ name: "fake_world", value: world, domain: "127.0.0.1", path: "/" }]);
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByRole("link", { name: "Se connecter" }).last().click();
    await page.getByRole("button", { name: persona, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    pages.push(page);
  }
  return pages;
}

function dayAfter(days: number): string {
  return new Date(Date.now() + days * 86_400_000 + 3_600_000).toISOString().slice(0, 10);
}
/** Dans six jours, ou sept si ce jour est un dimanche (un avertissement s'ajouterait). */
const WEEKDAY = new Date(`${dayAfter(6)}T12:00:00Z`).getUTCDay() === 0 ? dayAfter(7) : dayAfter(6);

test("élève et secrétaire : le motif du rejet arrive chez l'élève, la nouvelle pièce revient en vérification", async ({ browser }) => {
  test.slow();
  const [student, secretary] = (await openProfiles(browser, "Nouvel élève", "Secrétaire")) as [Page, Page];
  await student.goto("/offres/00000000-0000-4000-b000-000000000001");
  await student.getByRole("link", { name: "Souscrire cette offre" }).click();
  await student.getByRole("button", { name: "Obtenir mon devis" }).click();
  await student.getByRole("button", { name: "Créer mon dossier" }).click();
  await student.getByRole("link", { name: "Continuer" }).click();
  const file = { name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") };
  for (const label of ["Pièce d’identité", "Certificat médical", "Photo d’identité"]) {
    await student.getByLabel(`Déposer : ${label}`).setInputFiles(file);
    await expect(student.getByText(`Remplacer : ${label}`)).toBeVisible();
  }
  await student.getByRole("link", { name: "Continuer" }).click();
  await student.getByRole("checkbox", { name: /j’accepte les conditions/i }).check();
  await student.getByRole("button", { name: "Soumettre mon dossier" }).click();
  await expect(student.getByRole("heading", { name: "Mon échéancier" })).toBeVisible();

  await secretary.goto("/secretaire/dossiers");
  await secretary.getByRole("link", { name: "Voir le dossier de Junior Mballa" }).click();
  const photo = secretary.getByRole("listitem", { name: "Photo d’identité" });
  await photo.getByRole("button", { name: "Rejeter la pièce : Photo d’identité" }).click();
  await photo.getByLabel("Motif du rejet").fill("Photo trop sombre");
  await photo.getByRole("button", { name: "Confirmer le rejet" }).click();
  await expect(photo.getByText("Refusé")).toBeVisible();
  // L'élève ne peut remplacer une pièce qu'une fois son dossier déclaré incomplet.
  await secretary.getByLabel("Motif (obligatoire pour un dossier incomplet)").fill("Photo à refaire");
  await secretary.getByRole("button", { name: "Déclarer le dossier incomplet" }).click();
  await expect(secretary.getByText("Incomplet", { exact: true })).toBeVisible();

  await student.reload();
  await expect(student.getByText("Motif du refus : Photo trop sombre")).toBeVisible();
  await expect(student.getByRole("link", { name: "Notifications, 2 non lues" })).toBeVisible();
  await student.getByLabel("Remplacer : Photo d’identité").setInputFiles(file);
  await expect(student.getByText("Photo trop sombre")).toHaveCount(0);
  await secretary.reload();
  await expect(photo.getByRole("button", { name: "Valider la pièce : Photo d’identité" })).toBeVisible();
});

test("élève et gérant : un refus motivé après paiement ouvre un remboursement que l'élève voit", async ({ browser }) => {
  test.slow();
  const [student, manager] = (await openProfiles(browser, "Nouvel élève", "Gérant")) as [Page, Page];
  await student.goto("/offres/00000000-0000-4000-b000-000000000001");
  await student.getByRole("link", { name: "Souscrire cette offre" }).click();
  await student.getByRole("button", { name: "Obtenir mon devis" }).click();
  await student.getByRole("button", { name: "Créer mon dossier" }).click();
  await student.getByRole("link", { name: "Continuer" }).click();
  for (const label of ["Pièce d’identité", "Certificat médical", "Photo d’identité"]) {
    await student.getByLabel(`Déposer : ${label}`).setInputFiles({ name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") });
    await expect(student.getByText(`Remplacer : ${label}`)).toBeVisible();
  }
  await student.getByRole("link", { name: "Continuer" }).click();
  await student.getByRole("checkbox", { name: /j’accepte les conditions/i }).check();
  await student.getByRole("button", { name: "Soumettre mon dossier" }).click();
  await student.getByLabel("Numéro Mobile Money").fill("677 12 34 56");
  await student.getByRole("button", { name: /^Payer/ }).click();
  await expect(student.getByText(/Payé le/)).toBeVisible({ timeout: 20_000 });
  // Le contrat reprend les trois montants de l'offre.
  await expect(student.getByText(/Prix total : 175\s000\sFCFA • Formation : 150\s000\sFCFA • Frais d’examen : 25\s000\sFCFA/)).toBeVisible();

  await manager.goto("/gerant/inscriptions?vue=toutes");
  await manager.getByRole("link", { name: "Junior Mballa" }).click();
  await manager.getByRole("button", { name: "Refuser l’inscription : Junior Mballa" }).click();
  const dialog = manager.getByRole("dialog");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(dialog.getByText("Indiquez le motif.")).toBeVisible();
  await dialog.getByLabel("Motif").fill("Plus de place ce trimestre");
  await dialog.getByRole("button", { name: "Confirmer" }).click();
  await expect(manager.getByRole("button", { name: /^Refuser l’inscription/ })).toHaveCount(0);
  await expect(manager.getByText(/Remboursement de 100\s000\sFCFA/)).toHaveCount(1);

  await student.reload();
  await expect(student.getByText("Votre inscription est refusée")).toBeVisible();
  await expect(student.getByText("Plus de place ce trimestre")).toBeVisible();
  await expect(student.getByText(/Remboursement de 100\s000\sFCFA/)).toContainText("Demandé");
  await expect(student.getByRole("button", { name: /^Payer/ })).toHaveCount(0);
  await student.goto("/eleve");
  await expect(student.getByRole("link", { name: "Payer maintenant" })).toHaveCount(0);
  await student.goto("/eleve/paiements");
  await expect(student.getByText(/vous n’avez plus rien à payer/)).toBeVisible();
  await expect(student.getByRole("cell", { name: /^FAKE-/ })).toBeVisible();
});

test("gérant, moniteur et élève : la séance planifiée est la même chez les trois", async ({ browser }) => {
  test.slow();
  const [manager, instructor, student, other] = (await openProfiles(browser, "Gérant", "Moniteur", "Élève", "Autre moniteur")) as [Page, Page, Page, Page];
  await manager.goto("/gerant/planning/nouvelle");
  const form = manager.getByRole("form", { name: "Planifier une séance" });
  await expect(form.getByRole("button", { name: "Planifier la séance" })).toBeEnabled();
  await form.getByLabel("Élève").selectOption({ label: "Awa Ndongo (permis B)" });
  await form.getByLabel("Moniteur").selectOption({ label: "Paul Kamga" });
  await form.getByLabel("Véhicule").selectOption({ label: "LT-204-BC" });
  await form.getByLabel("Date").fill(WEEKDAY);
  await form.getByLabel("Heure de début (Douala)").fill("13:30");
  await form.getByLabel("Durée (minutes)").fill("90");
  await form.getByLabel("Point de rendez-vous").fill("Marché central");
  await form.getByRole("button", { name: "Planifier la séance" }).click();
  await expect(manager).toHaveURL(/\/gerant\/planning\/[0-9a-f-]{36}$/);
  const id = manager.url().split("/").pop()!;

  await student.goto("/eleve/planning");
  await expect(student.getByText("Marché central")).toBeVisible();
  await expect(student.getByText(/13:30 – 15:00/)).toBeVisible();
  await expect(student.getByText(/Paul Kamga • Véhicule : LT-204-BC/)).toBeVisible();
  await instructor.goto(`/moniteur/planning/${id}`);
  await expect(instructor.getByRole("heading", { level: 1 })).toContainText("Awa Ndongo");
  // Un autre moniteur du même site ne la voit pas.
  expect((await other.goto(`/moniteur/planning/${id}`))?.status()).toBe(404);

  const cancel = manager.getByRole("form", { name: "Annuler la séance" });
  await expect(cancel.getByRole("button")).toBeEnabled();
  await cancel.getByLabel("Annulation à l’initiative de").selectOption("SCHOOL");
  await cancel.getByLabel("Motif de l’annulation").fill("Pluie");
  await cancel.getByRole("button", { name: "Annuler la séance" }).click();
  await expect(manager.getByText("Annulé", { exact: true })).toBeVisible();
  await student.goto(`/eleve/planning/${id}`);
  await expect(student.getByText("Annulé", { exact: true })).toBeVisible();
  await expect(student.getByText("Annulée par l’auto-école : Pluie. Aucune heure n’est retenue.")).toBeVisible();
});

test("élève, moniteur et gérant : le moniteur voit l'absence et « justificatif fourni », jamais l'explication", async ({ browser }) => {
  test.slow();
  const [student, instructor, manager] = (await openProfiles(browser, "Élève", "Moniteur", "Gérant")) as [Page, Page, Page];
  await student.goto("/eleve/planning");
  await student.getByRole("link", { name: /09:00 – 10:00/ }).click();
  await expect(student).toHaveURL(/\/eleve\/planning\/[0-9a-f-]{36}$/);
  const path = student.url().split("/").pop()!;
  await student.getByLabel("Motif de l’absence").fill("Hospitalisation de ma mère");
  await student.getByRole("button", { name: "Signaler mon absence" }).click();
  await expect(student.getByText("Votre absence est enregistrée.")).toBeVisible();
  await student.getByLabel("Justificatif d’absence").setInputFiles({ name: "certificat.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") });
  await expect(student.getByText(/Heures rendues/)).toBeVisible();

  await instructor.goto(`/moniteur/planning/${path}`);
  await expect(instructor.getByText(/Absence signalée au moins 24 h avant • enregistrée le .* • Justificatif fourni/)).toBeVisible();
  expect(await instructor.content()).not.toContain("Hospitalisation");
  await expect(instructor.getByRole("button", { name: /^Voir/ })).toHaveCount(0);

  await manager.goto("/gerant/absences?vue=eleves");
  const absence = manager.getByRole("article", { name: /^Awa Ndongo/ });
  await expect(absence).toContainText("Hospitalisation de ma mère");
  await expect(absence.getByRole("button", { name: /^Rendre les heures/ })).toHaveCount(0);
  // Le créneau libéré se propose à un autre élève, formulaire déjà rempli.
  await absence.getByRole("link", { name: /^Proposer ce créneau/ }).click();
  const form = manager.getByRole("form", { name: "Planifier une séance" });
  await expect(form.getByLabel("Heure de début (Douala)")).toHaveValue("09:00");
  await expect(form.getByLabel("Élève")).toHaveValue("");
});

test("moniteur et gérant : plages saisies par le moniteur, demande d'absence refusée avec un message", async ({ browser }) => {
  test.slow();
  const [instructor, manager] = (await openProfiles(browser, "Moniteur", "Gérant")) as [Page, Page];
  await instructor.goto("/moniteur/disponibilites");
  const slots = instructor.getByRole("form", { name: "Plages hebdomadaires" });
  const days = slots.getByLabel("Jour de la plage 1", { exact: true });
  await expect(slots.getByRole("button", { name: "Ajouter une plage" })).toBeEnabled();
  if ((await days.count()) === 0) await slots.getByRole("button", { name: "Ajouter une plage" }).click();
  await expect(days.getByRole("option", { name: "Dimanche" })).toHaveCount(0);
  await slots.getByLabel("Début de la plage 1", { exact: true }).fill("07:15");
  await slots.getByRole("button", { name: "Enregistrer les disponibilités" }).click();
  await expect(slots.getByRole("status")).toContainText("Disponibilités enregistrées");

  const ask = instructor.getByRole("form", { name: "Demander une absence" });
  await ask.getByLabel("Du", { exact: true }).fill(WEEKDAY);
  await ask.getByLabel("Au", { exact: true }).fill(WEEKDAY);
  await ask.getByLabel("Motif").fill("Mariage");
  await ask.getByRole("button", { name: "Envoyer la demande" }).click();
  const mine = instructor.getByRole("article").filter({ hasText: "Motif : Mariage" });
  await expect(mine.getByText("En attente", { exact: true })).toBeVisible();
  await mine.getByLabel(/^Justificatif/).setInputFiles({ name: "invitation.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.1 test") });
  await expect(mine.getByRole("button", { name: /^Voir : Justificatif/ })).toBeVisible();

  await manager.goto("/gerant/absences");
  const request = manager.getByRole("article").filter({ hasText: "Motif : Mariage" });
  await request.getByLabel("Message au moniteur").fill("Trop de séances ce jour-là");
  await request.getByRole("button", { name: "Refuser" }).click();
  await expect(request).toContainText("Refusée par Serge Etoa");
  await manager.goto("/gerant/personnel");
  await manager.getByRole("link", { name: "Disponibilités de Paul Kamga" }).click();
  await expect(manager.getByText(/07:15 – /)).toBeVisible();

  await instructor.reload();
  await expect(mine).toContainText("Trop de séances ce jour-là");
  await expect(mine.getByText("Refusé", { exact: true })).toBeVisible();
});

test("élève et gérant : les plages habituelles de l'élève se lisent sur son inscription, les séances passées dans son planning", async ({ browser }) => {
  test.slow();
  const [student, manager] = (await openProfiles(browser, "Élève", "Gérant")) as [Page, Page];
  await student.goto("/eleve/disponibilites");
  const form = student.getByRole("form", { name: "Plages hebdomadaires" });
  await expect(form.getByRole("button", { name: "Ajouter une plage" })).toBeEnabled();
  await form.getByRole("button", { name: "Ajouter une plage" }).click();
  await form.getByLabel("Jour de la plage 1", { exact: true }).selectOption("SUNDAY");
  await form.getByRole("button", { name: "Enregistrer les disponibilités" }).click();
  await expect(form.getByRole("status")).toContainText("Disponibilités enregistrées");
  await manager.goto("/gerant/inscriptions?vue=actives");
  await manager.getByRole("link", { name: "Awa Ndongo" }).click();
  await expect(manager.getByText("Dimanche : 08:00 – 12:00")).toBeVisible();

  await student.goto("/eleve/planning");
  await student.getByRole("link", { name: "Passées" }).click();
  await expect(student.getByText("Terminé").first()).toBeVisible();
});

test("moniteur et élève : les notes saisies pendant la séance arrivent chez l'élève", async ({ browser }) => {
  test.slow();
  const [instructor, student] = (await openProfiles(browser, "Moniteur", "Élève")) as [Page, Page];
  await expect(student.getByText("4 / 6", { exact: true })).toBeVisible();
  await instructor.getByRole("button", { name: /^Démarrer : Awa Ndongo/ }).click();
  await expect(instructor.getByRole("button", { name: /^Terminer : Awa Ndongo/ })).toBeVisible();
  await instructor.getByRole("link", { name: "Awa Ndongo" }).click();
  const form = instructor.getByRole("form", { name: "Saisie des notes" });
  await expect(form.getByRole("button", { name: "Valider l’évaluation" })).toBeEnabled();
  await form.getByLabel("Connaissance du véhicule (sur 6)").fill("5");
  await form.getByLabel("Circulation (sur 8)").fill("7");
  await form.getByLabel("Créneau (sur 6)").fill("6");
  await form.getByRole("button", { name: "Valider l’évaluation" }).click();
  await expect(instructor.getByText("Total : 18 / 20 • Seuil de 12/20 atteint")).toBeVisible();
  await instructor.getByRole("button", { name: /^Terminer : Awa Ndongo/ }).click();
  await expect(instructor.getByRole("button", { name: /: Awa Ndongo/ })).toHaveCount(0);

  await student.reload();
  await expect(student.getByText("6 / 6", { exact: true })).toBeVisible();
  await expect(student.getByRole("region", { name: "Ma progression" })).toContainText("Effectuées : 5 h");
});

test("élève, gérant et super-gérant : l'activation attend le premier versement, qui se retrouve dans les totaux", async ({ browser }) => {
  test.slow();
  const [manager, owner] = (await openProfiles(browser, "Gérant", "Super-gérant")) as [Page, Page];
  await expect(owner.getByRole("listitem").filter({ hasText: "Élèves actifs" })).toContainText("7");

  // Dossier complet, premier versement non payé.
  await manager.goto("/gerant/inscriptions");
  await manager.getByRole("link", { name: "Didier Fokou" }).click();
  await manager.getByRole("button", { name: "Valider l’inscription" }).click();
  await expect(manager.getByText("La première échéance doit être payée avant de continuer.")).toBeVisible();

  // Dossier complet et premier versement payé.
  await manager.goto("/gerant/inscriptions");
  await manager.getByRole("link", { name: "Chantal Mbarga" }).click();
  await manager.getByRole("button", { name: "Valider l’inscription" }).click();
  await expect(manager.getByRole("button", { name: "Valider l’inscription" })).toHaveCount(0);
  await owner.reload();
  await expect(owner.getByRole("listitem").filter({ hasText: "Élèves actifs" })).toContainText("8");
});
