import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DonutChart } from "./DonutChart";

describe("DonutChart", () => {
  it("écrit les pourcentages et regroupe au-delà de quatre parts", () => {
    render(<DonutChart slices={["A", "B", "C", "D", "E"].map((label, index) => ({ label, value: 5 - index }))} />);
    expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["A 33 %", "B 27 %", "C 20 %", "Autres 20 %"]);
  });
  it("le dit quand il n'y a rien", () => {
    render(<DonutChart slices={[{ label: "A", value: 0 }]} />);
    expect(screen.getByText("Aucune donnée à répartir.")).toBeInTheDocument();
  });
});
