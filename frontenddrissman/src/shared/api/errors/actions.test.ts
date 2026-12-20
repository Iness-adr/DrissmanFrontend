import { describe, expect, it } from "vitest";
import { actionFor } from "./actions";
import { ApiError, isTransient } from "./ApiError";

const error = (status: number, code?: string) => new ApiError(status, code ? { code } : {});

describe("actionFor", () => {
  it("propose une suite précise pour les codes du tunnel", () => {
    const context = { offerId: "o1", siteId: "s1" };
    expect(actionFor(error(409, "QUOTE_EXPIRED"), context)).toEqual({ label: "Demander un nouveau devis", href: "/souscrire/o1" });
    expect(actionFor(error(409, "OFFER_NOT_AVAILABLE"), context)).toMatchObject({ href: "/sites/s1" });
    expect(actionFor(error(409, "INSTALLMENT_ALREADY_PAID"))).toEqual({ label: "Actualiser", callback: "retry" });
    expect(actionFor(error(409, "ACTIVE_ENROLLMENT_EXISTS"))).toMatchObject({ href: "/eleve/inscriptions" });
    expect(actionFor(error(409, "REGISTRATION_ALREADY_EXISTS"))).toMatchObject({ href: "/eleve/inscriptions" });
    expect(actionFor(error(422, "DOCUMENTS_NOT_ALL_VALID"))).toMatchObject({ href: "#pieces" });
  });

  it("se rabat sur le type d'erreur, ou ne propose rien", () => {
    expect(actionFor(error(401), { loginNext: "/eleve" })).toEqual({ label: "Me reconnecter", href: "/login?next=%2Feleve" });
    expect(actionFor(error(502))).toEqual({ label: "Réessayer", callback: "retry" });
    expect(actionFor(error(0))).toEqual({ label: "Réessayer", callback: "retry" });
    expect(actionFor(error(403))).toBeNull();
    expect(actionFor(error(422, "INCONNU"))).toBeNull();
  });

  it("ne relance avec la même clé qu'après un échec transitoire", () => {
    expect([error(0), error(502), error(504)].map(isTransient)).toEqual([true, true, true]);
    expect([error(409, "QUOTE_EXPIRED"), error(400), error(403)].map(isTransient)).toEqual([false, false, false]);
    expect(isTransient(new TypeError("fetch"))).toBe(true);
  });
});
