import { describe, expect, it } from "vitest";
import { BUSINESS_ERROR_CODES } from "../generated/error-codes.gen";
import { ApiError, toApiError } from "./ApiError";
import { ERROR_MESSAGES } from "./messages";

describe("ApiError", () => {
  it("a un message français pour chacun des 51 codes du contrat", () => {
    expect(BUSINESS_ERROR_CODES).toHaveLength(51);
    for (const code of BUSINESS_ERROR_CODES) expect(toApiError({ code }, 422).message).toBe(ERROR_MESSAGES[code]);
  });

  it("affiche un message générique pour un code inconnu, sans reprendre le texte technique", () => {
    const error = toApiError({ code: "SOMETHING_NEW", title: "NullPointerException", detail: "stack" }, 422);
    expect(error.message).toBe("Une erreur est survenue. Veuillez réessayer.");
    expect(toApiError({ code: "toString" }, 422).message).toBe(error.message);
  });

  it("range les erreurs de champ par champ", () => {
    const error = toApiError({ errors: [{ field: "amount", message: "Montant obligatoire" }, { field: "amount", message: "autre" }] }, 400);
    expect(error.kind).toBe("invalid");
    expect(error.fieldErrors).toEqual({ amount: "Montant obligatoire" });
  });

  it("conserve les conflits et les alternatives de planning", () => {
    const slot = { startsAt: "2027-01-15T10:00:00Z", endsAt: "2027-01-15T11:00:00Z" };
    const error = toApiError({ code: "SCHEDULE_CONFLICT", conflicts: [{ resource: "VEHICLE" }], alternatives: [slot] }, 409);
    expect(error.alternatives).toEqual([slot]);
    expect(error.conflicts).toHaveLength(1);
  });

  it("tolère une réponse qui n'est pas un problem+json", () => {
    for (const body of ["<html>Bad gateway</html>", null, undefined]) {
      const error = toApiError(body, 502);
      expect(error).toBeInstanceOf(ApiError);
      expect(error.kind).toBe("upstream");
      expect(error.fieldErrors).toEqual({});
    }
    expect(toApiError(new TypeError("fetch failed"), 0).kind).toBe("network");
  });
});
