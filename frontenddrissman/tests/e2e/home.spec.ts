import { expect, test } from "@playwright/test";

test("la page d'accueil mène à la recherche", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /auto-école/ })).toBeVisible();
  await page.getByLabel("Ville").fill("Yaoundé");
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page).toHaveURL(/\/sites\?ville=Yaound/);
});
