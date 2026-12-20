import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("affiche le titre comme nom accessible de la fenêtre quand elle est ouverte", () => {
    render(
      <Modal open onClose={() => undefined} title="Confirmer le paiement">
        Contenu
      </Modal>
    );
    expect(screen.getByRole("dialog", { name: "Confirmer le paiement" })).toBeInTheDocument();
  });

  it("reste masquée quand elle est fermée", () => {
    render(
      <Modal open={false} onClose={() => undefined} title="Fermée">
        Contenu
      </Modal>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("demande la fermeture avec le bouton, Échap (événement cancel) et le fond", async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Titre">
        Contenu
      </Modal>
    );
    await userEvent.click(screen.getByRole("button", { name: "Fermer la fenêtre" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const dialog = screen.getByRole("dialog");
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
