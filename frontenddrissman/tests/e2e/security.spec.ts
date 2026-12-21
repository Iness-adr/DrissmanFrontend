import { expect, test } from "@playwright/test";

// En-têtes de sécurité, et vérification que la politique de contenu ne bloque rien d'utile.
test("les pages portent les en-têtes de sécurité, sans aucun blocage", async ({ page }) => {
  test.slow();
  const violations: string[] = [];
  page.on("console", message => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });

  const response = await page.goto("/");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  expect(headers["strict-transport-security"]).toBeTruthy();
  expect(headers["x-powered-by"]).toBeUndefined();

  for (const path of ["/sites", "/faq", "/contact", "/inscription-auto-ecole", "/login"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(violations).toEqual([]);
});

test("le relais garde sa politique stricte et le relais du Kernel est fermé", async ({ request }) => {
  const relayed = await request.get("/api/bff/api/v1/public/organization-plans");
  expect(relayed.headers()["content-security-policy"]).toBe("default-src 'none'; sandbox");
  expect((await request.get("/api/kernel/api/auth/me")).status()).toBe(403);
});
