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
  it("affiche l'état vide", () => {
    render(<PaymentHistory payments={[]} />);
    expect(screen.getByText("Aucun paiement pour le moment")).toBeInTheDocument();
  });
});
