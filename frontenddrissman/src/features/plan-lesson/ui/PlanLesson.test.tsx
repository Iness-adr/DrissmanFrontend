import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../../tests/mocks/server";
import { PlanLesson } from "./PlanLesson";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const ID = "00000000-0000-4000-8000-000000000001";
const resources = { instructors: [{ id: "i1", name: "M. Kamga" }], vehicles: [{ id: "v1", registration: "LT-001-AA" }] };
const initial = { enrollmentId: ID, instructorId: "i1", vehicleId: "v1", date: "2027-01-15", time: "09:00", duration: "60" };

beforeEach(() => sessionStorage.clear());

describe("PlanLesson", () => {
  it("affiche le conflit et ses alternatives, et reprend celle choisie", async () => {
    const sent: { startsAt: string; key: string | null }[] = [];
    server.use(
      http.post("*/api/v1/sites/:id/lessons", async ({ request }) => {
        const body = (await request.json()) as { startsAt: string };
        sent.push({ startsAt: body.startsAt, key: request.headers.get("Idempotency-Key") });
        return HttpResponse.json(
          {
            title: "x", status: 409, code: "SCHEDULE_CONFLICT",
            conflicts: [{ resource: "VEHICLE", resourceId: "v1", startsAt: "2027-01-15T08:00:00Z", endsAt: "2027-01-15T10:00:00Z" }, { resource: "STUDENT", resourceId: "s1", startsAt: "2027-01-15T08:00:00Z", endsAt: "2027-01-15T10:00:00Z" }],
            alternatives: [{ startsAt: "2027-01-15T10:00:00Z", endsAt: "2027-01-15T11:00:00Z", vehicleId: "v1" }]
          },
          { status: 409, headers: { "Content-Type": "application/problem+json" } }
        );
      })
    );
    render(<PlanLesson siteId={ID} students={[{ enrollmentId: ID, name: "Élève" }]} resources={resources} initial={initial} />);
    await userEvent.type(screen.getByLabelText(/Point de rendez-vous/), "Akwa");
    const submit = screen.getByRole("button", { name: "Planifier la séance" });
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);

    expect(await screen.findByRole("alert")).toHaveTextContent("Véhicule LT-001-AA indisponible");
    expect(screen.getByRole("alert")).toHaveTextContent("Élève indisponible");
    await userEvent.click(screen.getByRole("button", { name: /11:00 – 12:00/ }));
    expect(screen.getByLabelText(/Heure de début/)).toHaveValue("11:00");
    expect(sent).toHaveLength(1); // jamais de renvoi automatique

    await userEvent.click(submit);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]?.startsAt).toBe("2027-01-15T10:00:00.000Z");
    expect(sent[1]?.key).not.toBe(sent[0]?.key); // nouvelle intention après un refus
  });
});
