import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { RescheduleLesson } from "./RescheduleLesson";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

beforeEach(() => server.use(http.get("*/api/v1/sites/:id/planning-warnings", () => HttpResponse.json({ warnings: [] }))));

describe("RescheduleLesson", () => {
  it("envoie If-Match et Idempotency-Key, et signale un 412", async () => {
    const headers: (string | null)[] = [];
    server.use(
      http.post("*/api/v1/lessons/:id/rescheduling", ({ request }) => {
        headers.push(request.headers.get("If-Match"), request.headers.get("Idempotency-Key"));
        return problem(412, { code: "VERSION_CONFLICT" });
      })
    );
    const initial = { instructorId: "i1", vehicleId: "v1", date: "2027-01-15", time: "09:00", duration: "60" };
    render(<RescheduleLesson siteId="00000000-0000-4000-8000-000000000002" enrollmentId="00000000-0000-4000-8000-000000000003" lessonId="00000000-0000-4000-8000-000000000001" etag={'"7"'} resources={{ instructors: [{ id: "i1", name: "K" }], vehicles: [{ id: "v1", registration: "LT" }] }} initial={initial} />);
    await userEvent.type(screen.getByLabelText(/Motif/), "Pluie");
    const move = screen.getByRole("button", { name: "Replanifier" });
    await waitFor(() => expect(move).toBeEnabled());
    await userEvent.click(move);
    expect(await screen.findByRole("alert")).toHaveTextContent("changé");
    expect(headers[0]).toBe('"7"');
    expect(headers[1]).toBeTruthy();
  });

  it("garde la confirmation quand la séance revient du serveur avec une nouvelle version", async () => {
    server.use(http.post("*/api/v1/lessons/:id/rescheduling", () => HttpResponse.json({})));
    const props = { lessonId: "00000000-0000-4000-8000-000000000001", siteId: "00000000-0000-4000-8000-000000000002", enrollmentId: "00000000-0000-4000-8000-000000000003", resources: { instructors: [{ id: "i1", name: "K" }], vehicles: [{ id: "v1", registration: "LT" }] } };
    const initial = { instructorId: "i1", vehicleId: "v1", date: "2027-01-15", time: "09:00", duration: "60" };
    const { rerender } = render(<RescheduleLesson {...props} etag={'"7"'} initial={initial} />);
    await userEvent.type(screen.getByLabelText(/Motif/), "Pluie");
    await waitFor(() => expect(screen.getByRole("button", { name: "Replanifier" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Replanifier" }));
    expect(await screen.findByText("Séance replanifiée.")).toBeInTheDocument();
    rerender(<RescheduleLesson {...props} etag={'"8"'} initial={{ ...initial, time: "10:00" }} />);
    expect(screen.getByText("Séance replanifiée.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Motif/)).toHaveValue("");
    expect(screen.getByLabelText(/Heure de début/)).toHaveValue("10:00");
  });
});
