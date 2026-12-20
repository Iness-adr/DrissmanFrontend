import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KernelStatusCard } from "./KernelStatusCard";

describe("KernelStatusCard", () => {
  it("affiche le titre et l'URL de base de l'API", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/api/kernel");
    render(<KernelStatusCard />);
    expect(screen.getByRole("heading", { name: "Kernel client prêt" })).toBeInTheDocument();
    expect(screen.getByText("/api/kernel")).toBeInTheDocument();
  });
});
