// @vitest-environment node
import { describe, expect, it } from "vitest";
import { EnvError, getPublicEnv, getServerEnv } from "./env";

const TENANT = "11111111-1111-1111-1111-111111111111";

function stubServerEnv(overrides: Record<string, string | undefined> = {}) {
  const values: Record<string, string | undefined> = {
    DRISSMAN_API_URL: "http://localhost:8080/",
    KERNEL_BASE_URL: "https://kernel-core.yowyob.com",
    KERNEL_CLIENT_ID: "frontenddrissman",
    KERNEL_API_KEY: "",
    KERNEL_TENANT_ID: TENANT,
    KERNEL_ALLOWED_PATH_PREFIXES: "api/auth/, api/files/",
    ...overrides
  };
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

describe("getServerEnv", () => {
  it("lit des valeurs valides et normalise l'URL et les préfixes", () => {
    stubServerEnv();
    const env = getServerEnv();
    expect(env.DRISSMAN_API_URL).toBe("http://localhost:8080");
    expect(env.KERNEL_ALLOWED_PATH_PREFIXES).toEqual(["api/auth/", "api/files/"]);
    expect(env.KERNEL_API_KEY).toBe("");
  });

  it("échoue si DRISSMAN_API_URL est absente, en nommant la variable", () => {
    stubServerEnv({ DRISSMAN_API_URL: undefined });
    expect(() => getServerEnv()).toThrow(EnvError);
    expect(() => getServerEnv()).toThrow(/DRISSMAN_API_URL/);
  });

  it("n'affiche jamais la valeur d'une variable invalide", () => {
    stubServerEnv({ DRISSMAN_API_URL: "valeur-secrete-xyz", KERNEL_TENANT_ID: "autre-secret-abc" });
    try {
      getServerEnv();
      expect.unreachable("getServerEnv aurait dû échouer");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError);
      const message = (error as Error).message;
      expect(message).toMatch(/DRISSMAN_API_URL/);
      expect(message).toMatch(/KERNEL_TENANT_ID/);
      expect(message).not.toContain("valeur-secrete-xyz");
      expect(message).not.toContain("autre-secret-abc");
    }
  });
});

describe("getPublicEnv", () => {
  it("lit les variables publiques", () => {
    process.env.NEXT_PUBLIC_APP_NAME = "frontenddrissman";
    process.env.NEXT_PUBLIC_API_URL = "/api/kernel";
    process.env.NEXT_PUBLIC_KERNEL_TENANT_ID = TENANT;
    process.env.NEXT_PUBLIC_KERNEL_CLIENT_ID = "frontenddrissman";
    expect(getPublicEnv().NEXT_PUBLIC_API_URL).toBe("/api/kernel");
  });

  it("refuse un identifiant de tenant qui n'est pas un UUID", () => {
    process.env.NEXT_PUBLIC_KERNEL_TENANT_ID = "pas-un-uuid";
    expect(() => getPublicEnv()).toThrow(/NEXT_PUBLIC_KERNEL_TENANT_ID/);
  });
});
