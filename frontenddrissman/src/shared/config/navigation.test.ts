// @vitest-environment node
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Role } from "@/shared/api";
import { findEntry, menuFor, SPACES } from "./navigation";

/** Vrai si une page dédiée existe, quel que soit le groupe de routes : app/(gerant)/gerant/offres/page.tsx. */
const hasPage = (role: Role, slug: string) => readdirSync("app").some(group => existsSync(join("app", group, SPACES[role].path, slug, "page.tsx")));

describe("menu par rôle et par écran", () => {
  it("masque les entrées dont l'écran n'est pas actif", () => {
    expect(menuFor("GERANT").map(item => item.slug)).toEqual(["finances", "planning", "absences", "flotte", "offres", "inscriptions", "personnel", "site"]);
    expect(menuFor("SUPER_GERANT").map(item => item.slug)).toEqual(["sites", "personnel", "flotte"]);
    expect(findEntry("GERANT", "examens")).toBeUndefined();
    expect(findEntry("MONITEUR", "offres")).toBeUndefined();
    expect(findEntry("ELEVE", "paiements")?.label).toBe("Paiements");
  });

  it("n'active que des écrans qui existent, quelle que soit leur phase", () => {
    const roles = Object.keys(SPACES) as Role[];
    const missing = roles.flatMap(role => menuFor(role).filter(item => !hasPage(role, item.slug)).map(item => `${role} : ${item.slug}`));
    expect(missing).toEqual([]);
    expect(findEntry("SUPER_ADMIN", "commissions")?.phase).toBe("APRES_MVP");
  });
});
