import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("est de type « button » par défaut (ne soumet pas un formulaire par accident)", () => {
    render(<Button>Annuler</Button>);
    expect(screen.getByRole("button", { name: "Annuler" })).toHaveAttribute("type", "button");
  });

  it("appelle onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Valider" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("est désactivé et occupé pendant le chargement", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Payer
      </Button>
    );
    const button = screen.getByRole("button", { name: "Payer" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
