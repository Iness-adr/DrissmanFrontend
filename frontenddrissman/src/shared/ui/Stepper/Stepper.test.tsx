import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Stepper } from "./Stepper";

const STEPS = [{ label: "Identité" }, { label: "Pièces" }, { label: "Paiement" }];

describe("Stepper", () => {
  it("marque l'étape en cours avec aria-current et dit l'état de chaque étape en texte", () => {
    render(<Stepper label="Étapes de l'inscription" steps={STEPS} current={1} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("terminée");
    expect(items[1]).toHaveTextContent("en cours");
    expect(items[2]).toHaveTextContent("à venir");
  });
});
