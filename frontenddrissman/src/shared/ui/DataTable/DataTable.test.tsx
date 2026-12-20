import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable, sortToParam, type DataTableColumn } from "./DataTable";

type Row = { id: string; name: string; amount: number };

const ROWS: Row[] = [
  { id: "1", name: "Zoé", amount: 30000 },
  { id: "2", name: "Alain", amount: 15000 },
  { id: "3", name: "Mireille", amount: 45000 }
];

const COLUMNS: DataTableColumn<Row>[] = [
  { key: "name", header: "Élève", render: row => row.name, sortable: true },
  { key: "amount", header: "Montant", render: row => `${row.amount} XAF`, sortable: true, sortField: "amountDue", align: "end" },
  { key: "note", header: "Note", render: () => "—" }
];

function renderTable(props: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return render(<DataTable caption="Inscriptions du site" columns={COLUMNS} rows={ROWS} getRowId={row => row.id} {...props} />);
}

describe("sortToParam", () => {
  it("produit le paramètre sort du contrat", () => {
    expect(sortToParam({ field: "createdAt", direction: "asc" })).toBe("createdAt");
    expect(sortToParam({ field: "createdAt", direction: "desc" })).toBe("-createdAt");
    expect(sortToParam(null)).toBeUndefined();
  });
});

describe("DataTable", () => {
  it("affiche les en-têtes et les lignes dans l'ordre reçu, sans les retrier", () => {
    renderTable();
    expect(screen.getByRole("table", { name: "Inscriptions du site" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Élève", "Montant", "Note"]);
    const bodyRows = screen.getAllByRole("row").slice(1);
    expect(bodyRows.map(row => within(row).getAllByRole("cell")[0]?.textContent)).toEqual(["Zoé", "Alain", "Mireille"]);
  });

  it("indique le tri actif avec aria-sort et laisse les autres colonnes à « none »", () => {
    renderTable({ sort: { field: "amountDue", direction: "desc" }, onSortChange: () => undefined });
    expect(screen.getByRole("columnheader", { name: "Montant" })).toHaveAttribute("aria-sort", "descending");
    expect(screen.getByRole("columnheader", { name: "Élève" })).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Note" })).not.toHaveAttribute("aria-sort");
  });

  it("demande un tri croissant, puis décroissant, puis aucun tri", async () => {
    const onSortChange = vi.fn();
    const { rerender } = renderTable({ onSortChange });
    await userEvent.click(screen.getByRole("button", { name: "Élève" }));
    expect(onSortChange).toHaveBeenLastCalledWith({ field: "name", direction: "asc" });

    rerender(<DataTable caption="c" columns={COLUMNS} rows={ROWS} getRowId={row => row.id} sort={{ field: "name", direction: "asc" }} onSortChange={onSortChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Élève" }));
    expect(onSortChange).toHaveBeenLastCalledWith({ field: "name", direction: "desc" });

    rerender(<DataTable caption="c" columns={COLUMNS} rows={ROWS} getRowId={row => row.id} sort={{ field: "name", direction: "desc" }} onSortChange={onSortChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Élève" }));
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  it("utilise sortField pour le champ envoyé au serveur", async () => {
    const onSortChange = vi.fn();
    renderTable({ onSortChange });
    await userEvent.click(screen.getByRole("button", { name: "Montant" }));
    expect(onSortChange).toHaveBeenCalledWith({ field: "amountDue", direction: "asc" });
  });

  it("trie au clavier (Entrée) et n'a pas de bouton sur une colonne non triable", async () => {
    const onSortChange = vi.fn();
    renderTable({ onSortChange });
    expect(screen.queryByRole("button", { name: "Note" })).not.toBeInTheDocument();
    screen.getByRole("button", { name: "Élève" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(onSortChange).toHaveBeenCalledOnce();
  });

  it("affiche des lignes de chargement et marque la zone comme occupée", () => {
    renderTable({ loading: true, rows: [] });
    expect(screen.getByRole("region", { name: "Inscriptions du site" })).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Zoé")).not.toBeInTheDocument();
    expect(screen.getByText("Chargement des données…")).toBeInTheDocument();
  });

  it("affiche l'état vide quand il n'y a aucune ligne", () => {
    renderTable({ rows: [], emptyTitle: "Aucune inscription", emptyDescription: "Les inscriptions apparaîtront ici." });
    expect(screen.getByRole("heading", { name: "Aucune inscription" })).toBeInTheDocument();
  });

  it("affiche l'état d'erreur avec un bouton Réessayer", async () => {
    const onRetry = vi.fn();
    renderTable({ error: true, onRetry });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("délègue la pagination : demande la page suivante sans découper les lignes", async () => {
    const onPageChange = vi.fn();
    renderTable({ pagination: { page: 0, size: 3, totalItems: 12, onPageChange } });
    expect(screen.getAllByRole("row")).toHaveLength(1 + ROWS.length);
    await userEvent.click(screen.getByRole("button", { name: "Page suivante" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
