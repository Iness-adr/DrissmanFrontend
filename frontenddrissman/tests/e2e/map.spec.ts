import { expect, test, type Page } from "@playwright/test";

// Carte de la vitrine. Aucune tuile n'est demandée à OpenStreetMap : elles sont remplacées ici.
const TILES = /tile\.openstreetmap\./;
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const SITE = "00000000-0000-4000-9100-000000000001";
const MESSAGE = "La carte est indisponible";

/** Note l'en-tête Referer de chaque tuile demandée. */
async function fakeTiles(page: Page) {
  const referers: (string | undefined)[] = [];
  await page.route(TILES, async route => {
    referers.push((await route.request().allHeaders()).referer);
    await route.fulfill({ contentType: "image/png", body: PIXEL });
  });
  return referers;
}

// OpenStreetMap remplace les tuiles par « Access blocked » quand la requête n'a pas de Referer.
for (const [name, path] of [["recherche", "/sites?ville=Yaound%C3%A9"], ["fiche", `/sites/${SITE}`]] as const) {
  test(`${name} : les tuiles sont demandées avec l'origine du site, sans le chemin`, async ({ page, baseURL }) => {
    const referers = await fakeTiles(page);
    await page.goto(path);
    await expect.poll(() => referers.length).toBeGreaterThan(0);
    expect([...new Set(referers)]).toEqual([`${baseURL}/`]);
  });
}

test("fond de carte en panne : la liste seule et un message clair", async ({ page }) => {
  await page.route(TILES, route => route.abort());
  await page.goto("/sites");
  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByRole("region", { name: "Carte des auto-écoles" })).toHaveCount(0);
  await expect(page.getByRole("article").first()).toBeVisible();
  await page.goto(`/sites/${SITE}`);
  await expect(page.getByText(MESSAGE)).toBeVisible();
});

test("service cartographique indisponible (MAP_SERVICE_UNAVAILABLE) : liste seule", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/sites?lat=89&lng=0&rayon=5");
  await expect(page.getByText("La carte et la recherche autour de vous sont momentanément indisponibles")).toBeVisible();
  await expect(page.getByRole("region", { name: "Carte des auto-écoles" })).toHaveCount(0);
  await expect(page.getByRole("article").first()).toBeVisible();
});

test("la carte et sa vignette tiennent dans l'écran d'un ordinateur", async ({ page }) => {
  await fakeTiles(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/sites");
  await expect(page.getByRole("link", { name: /^Voir Auto-École/ })).toBeInViewport({ ratio: 1 });
});

test("sur mobile, la carte précède les résultats", async ({ page }) => {
  await fakeTiles(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/sites");
  const map = await page.getByRole("region", { name: "Carte des auto-écoles" }).boundingBox();
  const first = await page.getByRole("article").first().boundingBox();
  expect(map!.y).toBeLessThan(first!.y);
  expect(map!.height).toBeGreaterThan(200);
});

// La sélection agrandissait le repère avec `scale`, qui multiplie aussi sa position : il quittait la carte.
test("le repère choisi reste à sa place, dans la carte", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/sites");
  const map = page.getByRole("region", { name: "Carte des auto-écoles" });
  const pin = map.getByRole("button", { name: "Auto-École Horizon" });
  await expect(pin).toBeVisible();
  const center = async () => {
    const box = (await pin.boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const before = await center();
  await pin.click();
  await expect(page.getByRole("link", { name: "Voir Auto-École Horizon" })).toBeVisible();
  const after = await center();
  expect(Math.hypot(after[0]! - before[0]!, after[1]! - before[1]!)).toBeLessThan(3);
  const frame = (await map.boundingBox())!;
  for (const marker of await map.getByRole("button", { name: /^Auto-/ }).all()) {
    const box = (await marker.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
    expect(box.x).toBeGreaterThanOrEqual(frame.x);
  }
});
