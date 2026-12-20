import { describe, expect, it } from "vitest";
import type { Payment } from "@/shared/api";
import { latestPaymentByInstallment } from "./latest";

const payment = (id: string, installmentId: string, status: Payment["status"]): Payment => ({ id, installmentId, status, enrollmentId: "e", method: "CARD", amount: { amount: 1, currency: "XAF" }, createdAt: "2026-12-20T10:00:00Z" });

describe("latestPaymentByInstallment", () => {
  it("garde le premier (le plus récent) de chaque échéance", () => {
    const map = latestPaymentByInstallment([payment("p3", "i1", "PENDING"), payment("p2", "i2", "FAILED"), payment("p1", "i1", "FAILED")]);
    expect(map.get("i1")?.id).toBe("p3");
    expect(map.get("i2")?.id).toBe("p2");
  });
});
