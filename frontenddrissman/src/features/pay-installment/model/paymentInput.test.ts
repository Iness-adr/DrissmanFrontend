import { describe, expect, it } from "vitest";
import { normalizePhone, paymentFormSchema, safeRedirectUrl } from "./paymentInput";

describe("numéro de téléphone", () => {
  it("accepte les écritures usuelles et ajoute l'indicatif", () => {
    expect(normalizePhone("6 12 34 56 78")).toBe("237612345678");
    expect(normalizePhone("+237 6 12 34 56 78")).toBe("237612345678");
    expect(normalizePhone("237612345678")).toBe("237612345678");
  });
  it("refuse le reste", () => {
    for (const bad of ["", "12345", "712345678", "61234567", "6123456789", "abc"]) expect(normalizePhone(bad)).toBeNull();
  });
});

describe("formulaire de paiement", () => {
  it("exige le numéro pour Mobile Money, pas pour la carte", () => {
    expect(paymentFormSchema.safeParse({ method: "ORANGE_MONEY", phone: "" }).success).toBe(false);
    expect(paymentFormSchema.safeParse({ method: "MTN_MOBILE_MONEY", phone: "612345678" }).success).toBe(true);
    expect(paymentFormSchema.safeParse({ method: "CARD" }).success).toBe(true);
  });
});

describe("adresse de redirection", () => {
  it("n'accepte que https, et la boucle locale hors production", () => {
    expect(safeRedirectUrl("https://pay.example/x", false)).toBe("https://pay.example/x");
    expect(safeRedirectUrl("http://127.0.0.1:8089/pay", false)).toBeNull();
    expect(safeRedirectUrl("http://127.0.0.1:8089/pay", true)).toBe("http://127.0.0.1:8089/pay");
    expect(safeRedirectUrl("http://evil.example/", true)).toBeNull();
    expect(safeRedirectUrl("javascript:alert(1)", true)).toBeNull();
    expect(safeRedirectUrl(undefined, true)).toBeNull();
  });
});
