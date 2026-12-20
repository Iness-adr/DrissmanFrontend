import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardBlock } from "./DashboardBlock";

describe("DashboardBlock", () => {
  it("affiche le contenu", () => {
    render(<DashboardBlock id="a" title="Quotas">contenu</DashboardBlock>);
    expect(screen.getByRole("region", { name: "Quotas" })).toHaveTextContent("contenu");
  });
  it("affiche l'état vide sans inventer de valeur", () => {
    render(<DashboardBlock id="a" title="Prochaine séance" empty={{ title: "Aucune séance planifiée" }}>contenu</DashboardBlock>);
    expect(screen.getByText("Aucune séance planifiée")).toBeInTheDocument();
    expect(screen.queryByText("contenu")).not.toBeInTheDocument();
  });
  it("affiche l'erreur en français et garde le titre", () => {
    render(<DashboardBlock id="a" title="Quotas" failed>contenu</DashboardBlock>);
    expect(screen.getByRole("alert")).toHaveTextContent("n’ont pas pu être chargées");
    expect(screen.getByRole("heading", { name: "Quotas" })).toBeInTheDocument();
  });
});
