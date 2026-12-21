import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { RescheduleLesson } from "./RescheduleLesson";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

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
    render(<RescheduleLesson lessonId="00000000-0000-4000-8000-000000000001" etag={'"7"'} resources={{ instructors: [{ id: "i1", name: "K" }], vehicles: [{ id: "v1", registration: "LT" }] }} initial={initial} />);
    await userEvent.type(screen.getByLabelText(/Motif/), "Pluie");
    const move = screen.getByRole("button", { name: "Replanifier" });
    await waitFor(() => expect(move).toBeEnabled());
    await userEvent.click(move);
    expect(await screen.findByRole("alert")).toHaveTextContent("changé");
    expect(headers[0]).toBe('"7"');
    expect(headers[1]).toBeTruthy();
  });
});
