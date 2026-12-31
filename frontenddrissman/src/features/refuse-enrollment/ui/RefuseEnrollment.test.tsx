import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { RefuseEnrollment } from "./RefuseEnrollment";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

async function open() {
  render(<RefuseEnrollment enrollmentId="00000000-0000-4000-8000-000000000001" studentName="Awa" />);
  const button = screen.getByRole("button", { name: "Refuser l’inscription : Awa" });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
}

describe("RefuseEnrollment", () => {
  it("exige un motif d'au moins trois caractères, puis l'envoie", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post("*/api/v1/enrollments/:id/refusal", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({});
      })
    );
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    expect(screen.getByText("Indiquez le motif.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Motif/), "ab");
    await userEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    expect(screen.getByText("Le motif doit contenir au moins 3 caractères.")).toBeInTheDocument();
    expect(bodies).toEqual([]);
    await userEvent.type(screen.getByLabelText(/Motif/), "c");
    await userEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(bodies).toEqual([{ reason: "abc" }]);
  });

  it("affiche l'erreur du serveur si l'inscription a déjà changé d'état", async () => {
    server.use(http.post("*/api/v1/enrollments/:id/refusal", () => problem(409, { code: "INVALID_STATUS_TRANSITION" })));
    await open();
    await userEvent.type(screen.getByLabelText(/Motif/), "Doublon");
    await userEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
