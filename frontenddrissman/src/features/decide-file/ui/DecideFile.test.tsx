import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { DecideFile } from "./DecideFile";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const ID = "00000000-0000-4000-8000-000000000001";
const click = async (name: string) => {
  const button = screen.getByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
};

describe("DecideFile", () => {
  it("exige un motif pour un dossier incomplet", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post("*/api/v1/enrollments/:id/file-decisions", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({});
      })
    );
    render(<DecideFile enrollmentId={ID} allDocumentsValid={false} />);
    await click("Déclarer le dossier incomplet");
    expect(screen.getByText(/Indiquez ce qui manque/)).toBeInTheDocument();
    expect(bodies).toEqual([]);
  });

  it("traite DOCUMENTS_NOT_ALL_VALID avec un message et une action", async () => {
    server.use(http.post("*/api/v1/enrollments/:id/file-decisions", () => problem(422, { code: "DOCUMENTS_NOT_ALL_VALID" })));
    render(<DecideFile enrollmentId={ID} allDocumentsValid={false} />);
    await click("Déclarer le dossier complet");
    expect(await screen.findByRole("alert")).toHaveTextContent("Toutes les pièces doivent être validées");
    expect(screen.getByRole("link", { name: "Voir les pièces" })).toHaveAttribute("href", "#pieces");
  });
});
