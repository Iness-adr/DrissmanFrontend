import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./Field";

describe("Field", () => {
  it("relie le libellé au champ", () => {
    render(<Field label="Nom" />);
    expect(screen.getByLabelText("Nom")).toBeInTheDocument();
  });

  it("relie l'aide et l'erreur au champ et le marque invalide", () => {
    render(<Field label="Téléphone" help="Format 6XXXXXXXX" error="Numéro invalide" />);
    const input = screen.getByLabelText("Téléphone");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy.split(" ")).toHaveLength(2);
    expect(screen.getByText("Format 6XXXXXXXX").id).toBe(describedBy.split(" ")[0]);
    expect(screen.getByText("Numéro invalide").closest("p")?.id).toBe(describedBy.split(" ")[1]);
  });

  it("n'affiche pas le message de validation quand il y a une erreur", () => {
    render(<Field label="Email" error="Email invalide" validMessage="Email valide" />);
    expect(screen.queryByText("Email valide")).not.toBeInTheDocument();
  });

  it("affiche le message de validation d'un champ valide", () => {
    render(<Field label="Email" validMessage="Email valide" />);
    expect(screen.getByText("Email valide")).toBeInTheDocument();
  });

  it("indique visuellement un champ obligatoire sans polluer le nom accessible", () => {
    render(<Field label="Nom" required />);
    expect(screen.getByLabelText(/Nom/)).toBeRequired();
  });
});
