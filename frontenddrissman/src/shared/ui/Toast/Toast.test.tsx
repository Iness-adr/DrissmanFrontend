import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "./Toast";

function Trigger({ variant, duration }: { variant?: "error" | "success"; duration?: number }) {
  const toast = useToast();
  return <button onClick={() => toast.show({ message: "Enregistré", variant, duration })}>Afficher</button>;
}

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("affiche un message annoncé poliment puis le retire après la durée", async () => {
    render(
      <ToastProvider>
        <Trigger variant="success" duration={1000} />
      </ToastProvider>
    );
    await userEvent.click(screen.getByRole("button", { name: "Afficher" }));
    expect(screen.getByRole("status")).toHaveTextContent("Enregistré");
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("garde une erreur affichée, annoncée tout de suite, jusqu'à fermeture", async () => {
    render(
      <ToastProvider>
        <Trigger variant="error" />
      </ToastProvider>
    );
    await userEvent.click(screen.getByRole("button", { name: "Afficher" }));
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Enregistré");
    await userEvent.click(screen.getByRole("button", { name: "Fermer la notification" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("exige un ToastProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
