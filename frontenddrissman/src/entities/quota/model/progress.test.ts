import { describe, expect, it } from "vitest";
import { completionPercent } from "./progress";

const balance = (purchasedMinutes: number, completedMinutes: number) => ({ purchasedMinutes, completedMinutes, plannedMinutes: 0, cancelledMinutes: 0, remainingMinutes: purchasedMinutes - completedMinutes });

describe("completionPercent", () => {
  it("cumule les soldes et reste entre 0 et 100", () => {
    expect(completionPercent(balance(600, 300), balance(600, 0))).toBe(25);
    expect(completionPercent(balance(60, 120))).toBe(100);
    expect(completionPercent(balance(0, 0))).toBe(0);
  });
});
