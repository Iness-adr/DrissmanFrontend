import { describe, expect, it } from "vitest";
import { settlementState } from "./methods";

describe("settlementState", () => {
  it("calcule l'état depuis l'échéancier", () => {
    expect(settlementState([])).toBe("none");
    expect(settlementState([{ status: "DUE" }, { status: "DUE" }])).toBe("none");
    expect(settlementState([{ status: "PAID" }, { status: "DUE" }])).toBe("partial");
    expect(settlementState([{ status: "PAID" }, { status: "OVERDUE" }])).toBe("partial");
    expect(settlementState([{ status: "PAID" }, { status: "PAID" }])).toBe("settled");
  });
});
