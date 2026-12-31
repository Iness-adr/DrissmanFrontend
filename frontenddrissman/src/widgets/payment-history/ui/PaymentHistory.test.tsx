import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Payment } from "@/shared/api";
import { PaymentHistory } from "./PaymentHistory";

const payment = (id: string, status: Payment["status"]): Payment => ({ id, enrollmentId: "e", installmentId: "i", amount: { amount: 100000, currency: "XAF" }, method: "ORANGE_MONEY", status, createdAt: "2026-12-20T10:00:00Z" });

describe("PaymentHistory", () => {
  it("propose le reçu seulement pour un paiement confirmé", () => {
    render(<PaymentHistory payments={[payment("p1", "SUCCEEDED"), payment("p2", "PENDING"), payment("p3", "FAILED")]} />);
    expect(screen.getAllByRole("button", { name: "Télécharger le reçu" })).toHaveLength(1);
    expect(screen.getAllByText("Orange Money")).toHaveLength(3);
  });
  it("montre la référence, la date de rapprochement et le remboursement demandé", () => {
    const refund = { id: "r", paymentId: "p1", amount: { amount: 100000, currency: "XAF" as const }, reason: "Refus", status: "REQUESTED" as const, createdAt: "2026-12-22T10:00:00Z" };
    render(<PaymentHistory payments={[{ ...payment("p1", "SUCCEEDED"), providerReference: "FAKE-000011", reconciledAt: "2026-12-20T10:05:00Z", refund }]} />);
    expect(screen.getByRole("cell", { name: "FAKE-000011" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "20/12/2026 11:05" })).toBeInTheDocument();
    expect(screen.getByText(/Remboursement de/)).toHaveTextContent("Demandé");
  });
  it("affiche l'état vide", () => {
    render(<PaymentHistory payments={[]} />);
    expect(screen.getByText("Aucun paiement pour le moment")).toBeInTheDocument();
  });
});
