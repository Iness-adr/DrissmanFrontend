import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STATUS_TABLE } from "@/shared/theme";
import { StatusBadge } from "./StatusBadge";

// Énumérations de statut du contrat (docs/api/drissman-openapi.yaml, version 1.0.0-rc.1), recopiées ici :
// la génération des types (prompt 4) remplacera cette liste.
const CONTRACT_STATUS_VALUES = [
  "PENDING", "ACTIVE", "REJECTED", "SUSPENDED", "DEACTIVATED", "INACTIVE",
  "DRAFT", "PUBLISHED", "EXPIRED", "WITHDRAWN",
  "SUBMITTED", "REFUSED", "TERMINATED", "COMPLETED",
  "UNDER_REVIEW", "INCOMPLETE", "COMPLETE", "VALID",
  "AMENDMENT_ISSUED", "APPROVED", "ACCEPTED", "EFFECTIVE", "DECLINED",
  "SUCCEEDED", "FAILED", "REFUNDED", "DUE", "PAID", "OVERDUE",
  "REQUESTED", "PLANNED", "IN_PROGRESS", "CANCELLED", "ABSENT",
  "RECORDED", "AWAITING_JUSTIFICATION", "JUSTIFICATION_SUBMITTED", "JUSTIFIED", "JUSTIFICATION_REJECTED",
  "PENDING_REVIEW", "RETURNED", "AWAITING_VERIFICATION", "REPORTED", "HIDDEN", "OPEN", "RESOLVED"
];

describe("table des statuts", () => {
  it.each(CONTRACT_STATUS_VALUES)("couvre la valeur du contrat %s", value => {
    expect(STATUS_TABLE).toHaveProperty(value);
  });

  it("donne un libellé non vide à chaque statut", () => {
    for (const definition of Object.values(STATUS_TABLE)) {
      expect(definition.label.trim()).not.toBe("");
    }
  });
});

describe("StatusBadge", () => {
  it("affiche le libellé français et une icône décorative", () => {
    const { container } = render(<StatusBadge status="PENDING" />);
    expect(screen.getByText("En attente")).toBeInTheDocument();
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("ne repose pas sur la couleur seule : le libellé est dans le texte accessible", () => {
    render(<StatusBadge status="REFUSED" />);
    expect(screen.getByText("Refusé")).toBeVisible();
  });

  it.each([
    ["ACTIVE", "active"],
    ["SUCCEEDED", "validated"],
    ["INCOMPLETE", "action-required"],
    ["ARCHIVED", "archived"],
    ["DRAFT", "neutral"]
  ])("associe %s à la tonalité %s", (status, tone) => {
    const { container } = render(<StatusBadge status={status} />);
    expect(container.firstElementChild).toHaveAttribute("data-tone", tone);
  });

  it("affiche un badge neutre générique pour une valeur inconnue, sans montrer la valeur technique", () => {
    const { container } = render(<StatusBadge status="VALEUR_TECHNIQUE_INCONNUE" />);
    expect(screen.getByText("Statut inconnu")).toBeInTheDocument();
    expect(container).not.toHaveTextContent("VALEUR_TECHNIQUE_INCONNUE");
    expect(container.firstElementChild).toHaveAttribute("data-tone", "neutral");
  });
});
