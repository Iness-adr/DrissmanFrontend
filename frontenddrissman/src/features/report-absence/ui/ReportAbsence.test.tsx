import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import type { AbsenceReport } from "@/shared/api";
import { ReportAbsence } from "./ReportAbsence";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const LESSON = "00000000-0000-4000-8000-0000000000d1";
const report: AbsenceReport = { id: "00000000-0000-4000-8000-0000000000f1", lessonId: LESSON, reportedBy: { id: "s", displayName: "Élève" }, reason: "x", type: "LATE_CANCELLATION", reportedAt: "2026-12-20T10:00:00Z", justificationDeadline: "2026-12-22T10:00:00Z", status: "AWAITING_JUSTIFICATION", restoredMinutes: 0, deductedMinutes: 30, justificationProvided: false };

beforeEach(() => sessionStorage.clear());

describe("ReportAbsence", () => {
  it("envoie une seule demande avec une Idempotency-Key, puis propose le justificatif", async () => {
    const keys: (string | null)[] = [];
    server.use(
      http.post("*/api/v1/lessons/:id/absence-reports", ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        return HttpResponse.json(report, { status: 201 });
      })
    );
    render(<ReportAbsence lessonId={LESSON} canReport initial={null} canJustify={false} />);
    await userEvent.type(await screen.findByLabelText(/Motif de l’absence/), "Rendez-vous médical");
    const button = screen.getByRole("button", { name: "Signaler mon absence" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.dblClick(button);
    expect(await screen.findByText("Votre absence est enregistrée.")).toBeInTheDocument();
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(screen.getByText("Justificatif d’absence")).toBeInTheDocument();
    expect(screen.getByText(/Justificatif à déposer avant le/)).toBeInTheDocument();
    expect(screen.getByText("Heures retenues pour cette séance : 30 min")).toBeInTheDocument();
  });

  it("relit une absence déjà enregistrée : pièce encore possible, ou délai dépassé", () => {
    const { rerender } = render(<ReportAbsence lessonId={LESSON} canReport={false} initial={report} canJustify />);
    expect(screen.getByText("Justificatif d’absence")).toBeInTheDocument();
    expect(screen.queryByText("Votre absence est enregistrée.")).not.toBeInTheDocument();
    rerender(<ReportAbsence lessonId={LESSON} canReport={false} initial={report} canJustify={false} />);
    expect(screen.queryByText("Justificatif d’absence")).not.toBeInTheDocument();
    expect(screen.getByText(/Le délai pour déposer un justificatif est dépassé/)).toBeInTheDocument();
  });

  it("dit qui a rendu les heures, et pourquoi", () => {
    const restitution = { origin: "MANAGER" as const, minutes: 30, reason: "Panne vérifiée", restoredAt: "2026-12-23T10:00:00Z" };
    render(<ReportAbsence lessonId={LESSON} canReport={false} initial={{ ...report, restoredMinutes: 30, restitution }} canJustify={false} />);
    expect(screen.getByText(/Heures rendues le 23\/12\/2026 : 30 min \(geste de l’auto-école, motif : Panne vérifiée\)/)).toBeInTheDocument();
  });

  it("exige un motif avant tout envoi", async () => {
    render(<ReportAbsence lessonId={LESSON} canReport initial={null} canJustify={false} />);
    const button = await screen.findByRole("button", { name: "Signaler mon absence" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(await screen.findByText("Indiquez le motif de votre absence.")).toBeInTheDocument();
  });

  it("affiche le message français d'un refus du serveur", async () => {
    server.use(http.post("*/api/v1/lessons/:id/absence-reports", () => problem(409, { code: "INVALID_STATUS_TRANSITION" })));
    render(<ReportAbsence lessonId={LESSON} canReport initial={null} canJustify={false} />);
    await userEvent.type(await screen.findByLabelText(/Motif de l’absence/), "Maladie");
    const button = screen.getByRole("button", { name: "Signaler mon absence" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(await screen.findByRole("alert")).not.toHaveTextContent("SIMULATED");
    expect(screen.getByRole("button", { name: "Actualiser" })).toBeInTheDocument();
  });

  it("ne propose rien pour une séance qui n'est plus planifiée", () => {
    render(<ReportAbsence lessonId={LESSON} canReport={false} initial={null} canJustify={false} />);
    expect(screen.getByText("Cette séance ne peut plus être signalée absente.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Signaler mon absence" })).not.toBeInTheDocument();
  });
});
