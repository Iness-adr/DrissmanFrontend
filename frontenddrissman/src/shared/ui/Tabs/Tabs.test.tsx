import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tabs } from "./Tabs";

const TABS = [
  { id: "a", label: "Informations", content: "Contenu A" },
  { id: "b", label: "Paiements", content: "Contenu B" },
  { id: "c", label: "Historique", content: "Contenu C", disabled: true }
];

describe("Tabs", () => {
  it("affiche le premier onglet actif et son panneau", () => {
    render(<Tabs label="Dossier" tabs={TABS} />);
    expect(screen.getByRole("tablist", { name: "Dossier" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Informations" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Contenu A");
  });

  it("change d'onglet au clic", async () => {
    render(<Tabs label="Dossier" tabs={TABS} />);
    await userEvent.click(screen.getByRole("tab", { name: "Paiements" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Contenu B");
  });

  it("se pilote au clavier : flèches, Début et Fin, en sautant les onglets désactivés", async () => {
    render(<Tabs label="Dossier" tabs={TABS} />);
    screen.getByRole("tab", { name: "Informations" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Paiements" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Contenu B");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Informations" })).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Paiements" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Informations" })).toHaveFocus();
  });

  it("n'a que l'onglet actif dans l'ordre de tabulation", () => {
    render(<Tabs label="Dossier" tabs={TABS} />);
    expect(screen.getByRole("tab", { name: "Informations" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Paiements" })).toHaveAttribute("tabindex", "-1");
  });
});
