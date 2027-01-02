import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";
import { server } from "../../../../tests/mocks/server";
import { CancelLesson } from "./CancelLesson";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

it("l'origine de l'annulation est obligatoire, sans valeur par défaut, et part avec le motif", async () => {
  const sent: unknown[] = [];
  server.use(http.post("*/api/v1/lessons/:id/cancellation", async ({ request }) => (sent.push(await request.json()), HttpResponse.json({}))));
  render(<CancelLesson lessonId="00000000-0000-4000-8000-000000000001" etag={'"1"'} />);
  const button = screen.getByRole("button", { name: "Annuler la séance" });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.type(screen.getByLabelText(/Motif/), "Pluie");
  await userEvent.click(button);
  expect(screen.getByText("Indiquez qui est à l’origine de l’annulation.")).toBeInTheDocument();
  expect(sent).toHaveLength(0);
  await userEvent.selectOptions(screen.getByLabelText(/Annulation à l’initiative de/), "SCHOOL");
  expect(screen.getByText("Aucune heure n’est retenue à l’élève.")).toBeInTheDocument();
  await userEvent.click(button);
  await waitFor(() => expect(sent).toEqual([{ reason: "Pluie", origin: "SCHOOL" }]));
});
