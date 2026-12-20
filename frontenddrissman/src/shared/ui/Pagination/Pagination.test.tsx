import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";
import { getPageWindow } from "./pageWindow";

describe("getPageWindow", () => {
  it("liste toutes les pages quand il y en a peu", () => {
    expect(getPageWindow(0, 5)).toEqual([0, 1, 2, 3, 4]);
  });

  it("garde première et dernière page, avec des points de suspension", () => {
    expect(getPageWindow(10, 30)).toEqual([0, "ellipsis-start", 9, 10, 11, "ellipsis-end", 29]);
  });

  it("ne met pas de points de suspension pour un trou d'une seule page", () => {
    expect(getPageWindow(3, 20)).toEqual([0, 1, 2, 3, 4, "ellipsis-end", 19]);
  });

  it("retourne une liste vide sans page", () => {
    expect(getPageWindow(0, 0)).toEqual([]);
  });
});

describe("Pagination", () => {
  it("affiche l'intervalle d'éléments avec des numéros à partir de 1", () => {
    render(<Pagination page={1} size={20} totalItems={134} onPageChange={() => undefined} />);
    expect(screen.getByText("21–40 sur 134")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  it("demande la page demandée (indice à partir de 0) et désactive les bornes", async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={0} size={10} totalItems={25} onPageChange={onPageChange} />);
    expect(screen.getByRole("button", { name: "Page précédente" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Page suivante" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("désactive « suivante » sur la dernière page", () => {
    render(<Pagination page={2} size={10} totalItems={25} onPageChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeDisabled();
  });

  it("propose le choix de la taille de page", async () => {
    const onSizeChange = vi.fn();
    render(<Pagination page={0} size={20} totalItems={100} onPageChange={() => undefined} onSizeChange={onSizeChange} />);
    await userEvent.selectOptions(screen.getByLabelText("Lignes par page"), "50");
    expect(onSizeChange).toHaveBeenCalledWith(50);
  });

  it("annonce l'absence de résultat", () => {
    render(<Pagination page={0} size={20} totalItems={0} onPageChange={() => undefined} />);
    expect(screen.getByText("Aucun résultat")).toBeInTheDocument();
  });
});
