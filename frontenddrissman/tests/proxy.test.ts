// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SPACES } from "@/shared/config";
import { config, proxy } from "../proxy";

describe("proxy", () => {
  it("couvre chaque espace connecté", () => {
    const paths = [...Object.values(SPACES).map(space => space.path), "/espace", "/souscrire", "/profil", "/notifications", "/inscription-auto-ecole/forfait", "/inscription-auto-ecole/demande"];
    expect([...config.matcher].sort()).toEqual(paths.map(path => `${path}/:path*`).sort());
  });

  it("renvoie vers la connexion sans session, laisse passer sinon", () => {
    const anonymous = proxy(new NextRequest("http://app.local/gerant/offres?x=1"));
    expect(anonymous.headers.get("location")).toBe("http://app.local/login?next=%2Fgerant%2Foffres");
    const signedIn = proxy(new NextRequest("http://app.local/gerant", { headers: { cookie: "__Host-drissman_session=t" } }));
    expect(signedIn.headers.get("location")).toBeNull();
  });
});
