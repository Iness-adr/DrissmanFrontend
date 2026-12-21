import { describe, expect, it } from "vitest";
import { emptyOfferValues, installmentsTotal, parseOffer, type OfferFormValues } from "./form";

const valid: OfferFormValues = { ...emptyOfferValues(), name: "Permis B", trainingPrice: "100000", totalPrice: "125000", examFee: "25000", cancellationPolicy: "24 h", refundPolicy: "Aucun", validFrom: "2027-01-01", validUntil: "2027-12-31", installments: [{ amount: "75000", days: "0" }, { amount: "50000", days: "30" }] };

describe("formulaire d'offre", () => {
  it("produit une entrée en XAF et en minutes, aux dates de Douala", () => {
    const { input } = parseOffer(valid);
    expect(input?.totalPrice).toEqual({ amount: 125000, currency: "XAF" });
    expect(input?.practicalMinutes).toBe(1200);
    expect(input?.validFrom).toBe("2026-12-31T23:00:00.000Z");
    expect(input?.installments.map(item => item.rank)).toEqual([1, 2]);
  });
  it("refuse un échéancier qui n'égale pas le total", () => {
    expect(installmentsTotal(valid.installments)).toBe(125000);
    expect(parseOffer({ ...valid, totalPrice: "130000" }).errors?.installments).toMatch(/égale au prix total/);
  });
  it("refuse les champs vides, les décimales et une fin avant le début", () => {
    const { errors } = parseOffer({ ...valid, name: " ", trainingPrice: "1,5", validUntil: "2026-01-01" });
    expect(Object.keys(errors ?? {}).sort()).toEqual(["name", "trainingPrice", "validUntil"]);
  });
});
