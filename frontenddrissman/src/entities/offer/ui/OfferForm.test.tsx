import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OfferForm } from "./OfferForm";

describe("OfferForm", () => {
  it("affiche un total calculé, impossible à saisir, et propose les pièces hors liste de base", async () => {
    render(<OfferForm baseDocuments={{ B: ["IDENTITY_DOCUMENT", "PHOTO"] }} submitLabel="Enregistrer" pending={false} error={null} onSubmit={vi.fn()} onRetry={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled());
    await userEvent.type(screen.getByLabelText(/Prix de la formation/), "250000");
    await userEvent.clear(screen.getByLabelText(/Frais d’examen/));
    await userEvent.type(screen.getByLabelText(/Frais d’examen/), "50000");
    expect(screen.getByRole("status", { name: "Prix total" }).textContent?.replace(/\s/g, " ")).toBe("300 000 FCFA");
    expect(screen.queryByRole("textbox", { name: /Prix total/ })).toBeNull();
    expect(screen.getAllByRole("checkbox").map(item => item.closest("div")?.textContent)).toEqual(["Certificat médical, en plus de la liste de base", "Autre pièce, en plus de la liste de base"]);
  });
});
