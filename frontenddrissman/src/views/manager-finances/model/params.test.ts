import { describe, expect, it } from "vitest";
import { financesHref, parseFinances } from "./params";

describe("réglages du suivi des paiements", () => {
  it("ignore les valeurs invalides", () => {
    expect(parseFinances({ page: "-2", soldes: "x", retard: "oui" })).toEqual({ page: 0, soldes: 0, echeances: 0, overdueOnly: false, everyone: false });
  });
  it("change un tableau sans toucher aux autres", () => {
    const current = parseFinances({ page: "2", retard: "1" });
    expect(financesHref(current, { soldes: 1 }, "soldes")).toBe("/gerant/finances?page=2&soldes=1&retard=1#soldes");
    expect(financesHref(current, { page: 0, overdueOnly: false })).toBe("/gerant/finances");
  });
});
