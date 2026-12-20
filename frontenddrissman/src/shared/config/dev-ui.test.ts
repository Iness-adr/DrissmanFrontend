import { describe, expect, it } from "vitest";
import { isDevUiEnabled } from "./dev-ui";

describe("isDevUiEnabled", () => {
  it("est active en développement et en test", () => {
    expect(isDevUiEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(isDevUiEnabled({ NODE_ENV: "test" })).toBe(true);
  });

  it("est désactivée en production par défaut", () => {
    expect(isDevUiEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(isDevUiEnabled({ NODE_ENV: "production", ENABLE_DEV_UI: "" })).toBe(false);
    expect(isDevUiEnabled({ NODE_ENV: "production", ENABLE_DEV_UI: "false" })).toBe(false);
  });

  it("n'accepte que la valeur exacte « true » pour l'activer en production", () => {
    expect(isDevUiEnabled({ NODE_ENV: "production", ENABLE_DEV_UI: "true" })).toBe(true);
    expect(isDevUiEnabled({ NODE_ENV: "production", ENABLE_DEV_UI: "1" })).toBe(false);
  });
});
