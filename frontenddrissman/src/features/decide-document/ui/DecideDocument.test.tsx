import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { DecideDocument } from "./DecideDocument";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const ID = "00000000-0000-4000-8000-000000000001";

function record(respond: () => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.post("*/api/v1/enrollment-documents/:id/decisions", async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    })
  );
  return bodies;
}

const click = async (name: string) => {
  const button = screen.getByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
};

describe("DecideDocument", () => {
  it("exige un motif avant d'envoyer un rejet", async () => {
    const bodies = record(() => HttpResponse.json({}));
    render(<DecideDocument documentId={ID} label="Photo" />);
    await click("Rejeter la pièce : Photo");
    await click("Confirmer le rejet");
    expect(screen.getByText(/Indiquez le motif du rejet/)).toBeInTheDocument();
    expect(bodies).toEqual([]);
    await userEvent.type(screen.getByLabelText(/Motif du rejet/), " Floue ");
    await click("Confirmer le rejet");
    await waitFor(() => expect(bodies).toEqual([{ decision: "REJECT", reason: "Floue" }]));
  });

  it("valide une pièce sans motif", async () => {
    const bodies = record(() => HttpResponse.json({}));
    render(<DecideDocument documentId={ID} label="Photo" />);
    await click("Valider la pièce : Photo");
    await waitFor(() => expect(bodies).toEqual([{ decision: "VALIDATE" }]));
  });

  it.each([
    ["REASON_REQUIRED", 422, "Indiquez un motif."],
    ["INVALID_STATUS_TRANSITION", 409, "Cette action n’est plus possible dans l’état actuel. Rechargez la page."]
  ])("affiche %s en français", async (code, status, message) => {
    record(() => problem(status, { code }));
    render(<DecideDocument documentId={ID} label="Photo" />);
    await click("Valider la pièce : Photo");
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });
});
