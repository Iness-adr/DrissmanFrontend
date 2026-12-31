import { describe, expect, it } from "vitest";
import { emptyOfferValues, installmentsTotal, offerTotal, parseOffer, type OfferFormValues } from "./form";

const valid: OfferFormValues = { ...emptyOfferValues(), name: "Permis B", trainingPrice: "100000", examFee: "25000", cancellationPolicy: "24 h", refundPolicy: "Aucun", validFrom: "2027-01-01", validUntil: "2027-12-31", installments: [{ amount: "75000", days: "0" }, { amount: "50000", days: "30" }] };

describe("formulaire d'offre", () => {
  it("produit une entrée en XAF et en minutes, aux dates de Douala", () => {
    const { input } = parseOffer(valid);
    expect(input?.trainingPrice).toEqual({ amount: 100000, currency: "XAF" });
    expect(input?.practicalMinutes).toBe(1200);
    expect(input?.validFrom).toBe("2026-12-31T23:00:00.000Z");
    expect(input?.installments.map(item => item.rank)).toEqual([1, 2]);
  });
  it("calcule le total sans jamais l'envoyer : le serveur en est la source (décision 3)", () => {
    expect(offerTotal({ trainingPrice: "250000", examFee: "50000" })).toBe(300000);
    expect(offerTotal({ trainingPrice: "", examFee: "abc" })).toBe(0);
    expect(parseOffer(valid).input).not.toHaveProperty("totalPrice");
    expect(parseOffer(valid).input).not.toHaveProperty("examFeeIncluded");
  });
  it("transmet les pièces ajoutées à la liste de base", () => {
    expect(parseOffer({ ...valid, additionalDocuments: ["OTHER"] }).input?.additionalDocuments).toEqual(["OTHER"]);
  });
  it("refuse un échéancier qui n'égale pas le total", () => {
    expect(installmentsTotal(valid.installments)).toBe(125000);
    expect(parseOffer({ ...valid, examFee: "30000" }).errors?.installments).toMatch(/égale au prix total/);
  });
  it("refuse les champs vides, les décimales et une fin avant le début", () => {
    const { errors } = parseOffer({ ...valid, name: " ", trainingPrice: "1,5", validUntil: "2026-01-01" });
    expect(Object.keys(errors ?? {}).sort()).toEqual(["name", "trainingPrice", "validUntil"]);
  });
});
