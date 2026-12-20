import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import { ApiErrorPanel } from "./ApiErrorPanel";

describe("ApiErrorPanel", () => {
  it("affiche le message français et un lien d'action, jamais le texte technique", () => {
    const error = new ApiError(409, { code: "QUOTE_EXPIRED", title: "StackTrace", detail: "NullPointer" });
    render(<ApiErrorPanel error={error} context={{ offerId: "o1" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Ce devis a expiré. Demandez un nouveau devis.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("NullPointer");
    expect(screen.getByRole("link", { name: "Demander un nouveau devis" })).toHaveAttribute("href", "/souscrire/o1");
  });

  it("relance par le rappel de l'appelant", async () => {
    const onRetry = vi.fn();
    render(<ApiErrorPanel error={new ApiError(502)} onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
