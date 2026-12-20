import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { QuotaBalance } from "@/shared/api";
import { QuotaGauge } from "./QuotaGauge";

const balance = (extra: Partial<QuotaBalance> = {}): QuotaBalance => ({ purchasedMinutes: 1200, plannedMinutes: 120, completedMinutes: 300, cancelledMinutes: 60, remainingMinutes: 780, ...extra });

describe("QuotaGauge", () => {
  it("dit les minutes restantes et utilisées en texte", () => {
    render(<QuotaGauge label="Conduite" balance={balance()} />);
    expect(screen.getByText("13 h restantes sur 20 h")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Conduite : 7 h utilisées sur 20 h" })).toBeInTheDocument();
  });

  it("gère un solde épuisé ou négatif sans valeur absurde", () => {
    render(<QuotaGauge label="Code" balance={balance({ remainingMinutes: -30 })} />);
    expect(screen.getByText("0 min restantes sur 20 h")).toBeInTheDocument();
  });

  it("gère un quota vide", () => {
    render(<QuotaGauge label="Code" balance={balance({ purchasedMinutes: 0, remainingMinutes: 0, plannedMinutes: 0, completedMinutes: 0, cancelledMinutes: 0 })} />);
    expect(screen.getByRole("meter")).toHaveAttribute("value", "0");
  });
});
