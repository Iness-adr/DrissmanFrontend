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
      http.get("*/api/v1/sites/:id/planning-warnings", () => HttpResponse.json({ warnings: [] })),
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

  it("montre les avertissements avant de planifier, puis laisse passer ; un autre créneau est vérifié à nouveau", async () => {
    const [asked, sent]: [string[], unknown[]] = [[], []];
    server.use(
      http.get("*/api/v1/sites/:id/planning-warnings", ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("startsAt")!);
        return HttpResponse.json({ warnings: ["SUNDAY", "INSTRUCTOR_REQUEST_PENDING"] });
      }),
      http.post("*/api/v1/sites/:id/lessons", async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ id: ID }, { status: 201 });
      })
    );
    render(<PlanLesson siteId={ID} students={[{ enrollmentId: ID, name: "Élève" }]} resources={resources} initial={{ ...initial, date: "2027-01-17" }} />);
    const submit = screen.getByRole("button", { name: "Planifier la séance" });
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);
    expect(await screen.findByText("Cette séance tombe un dimanche.")).toBeInTheDocument();
    expect(screen.getByText(/Cette demande attend votre décision/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);

    await userEvent.type(screen.getByLabelText(/Heure de début/), "10:00");
    expect(screen.queryByText("Cette séance tombe un dimanche.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Planifier la séance" }));
    await userEvent.click(await screen.findByRole("button", { name: "Planifier malgré tout" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(asked).toHaveLength(2);
    // Le point de rendez-vous est facultatif : vide, il n'est pas envoyé.
    expect(sent[0]).not.toHaveProperty("meetingPoint");
  });

  it("si la vérification échoue, rien n'est planifié", async () => {
    const sent: unknown[] = [];
    server.use(http.get("*/api/v1/sites/:id/planning-warnings", () => HttpResponse.error()), http.post("*/api/v1/sites/:id/lessons", () => (sent.push(1), HttpResponse.json({ id: ID }, { status: 201 }))));
    render(<PlanLesson siteId={ID} students={[{ enrollmentId: ID, name: "Élève" }]} resources={resources} initial={initial} />);
    const submit = screen.getByRole("button", { name: "Planifier la séance" });
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });
});
