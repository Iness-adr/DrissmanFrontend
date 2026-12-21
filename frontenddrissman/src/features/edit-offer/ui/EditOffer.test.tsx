import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { Offer } from "@/shared/api";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { EditOffer } from "./EditOffer";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const xaf = (amount: number) => ({ amount, currency: "XAF" as const });
const offer: Offer = {
  id: "00000000-0000-4000-8000-000000000001", siteId: "s", versionId: "v", versionNumber: 1, status: "DRAFT", name: "Permis B", licenceCategory: "B",
  trainingPrice: xaf(100), examFee: xaf(0), examFeeIncluded: true, totalPrice: xaf(100), theoryMinutes: 60, practicalMinutes: 60, includedServices: [], excludedServices: [],
  cancellationPolicy: "24 h", lateCancellationDeductionPercent: 0, refundPolicy: "Aucun", installments: [{ rank: 1, amount: xaf(100), dueDaysAfterSubmission: 0 }],
  validFrom: "2027-01-01T00:00:00Z", validUntil: "2027-12-31T00:00:00Z", version: 3
};

describe("EditOffer", () => {
  it("envoie l'ETag et, sur 412, propose de recharger", async () => {
    let ifMatch: string | null = null;
    server.use(
      http.put("*/api/v1/offers/:id", ({ request }) => {
        ifMatch = request.headers.get("If-Match");
        return problem(412, { code: "VERSION_CONFLICT" });
      })
    );
    render(<EditOffer offer={offer} etag={'"3"'} />);
    const save = screen.getByRole("button", { name: "Enregistrer les modifications" });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("changé");
    expect(ifMatch).toBe('"3"');
    await userEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(refresh).toHaveBeenCalled();
  });
});
