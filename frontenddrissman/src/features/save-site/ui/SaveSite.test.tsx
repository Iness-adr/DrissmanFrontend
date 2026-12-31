import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { Site } from "@/shared/api";
import { server } from "../../../../tests/mocks/server";
import { SaveSite } from "./SaveSite";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const site: Site = {
  id: "s", organizationId: "o", name: "Akwa", phone: "+237600000000", email: "contact@exemple.cm", status: "ACTIVE", version: 1, licenceCategories: ["B"],
  address: { line: "1 rue des Essais", city: "Douala", district: "Akwa", location: { latitude: 4, longitude: 9 } },
  openingHours: [{ day: "MONDAY", opensAt: "08:00", closesAt: "17:00" }]
};

describe("SaveSite", () => {
  it("garde la position, n'envoie pas le nom sans droit, et enchaîne deux enregistrements avec la bonne version", async () => {
    const sent: { tag: string | null; body: unknown }[] = [];
    server.use(
      http.patch("*/api/v1/sites/s", async ({ request }) => {
        sent.push({ tag: request.headers.get("If-Match"), body: await request.json() });
        return HttpResponse.json(site, { headers: { ETag: `"${sent.length + 1}"` } });
      })
    );
    render(<SaveSite site={site} etag={'"1"'} />);
    const save = screen.getByRole("button", { name: "Enregistrer la fiche" });
    await waitFor(() => expect(save).toBeEnabled());
    expect(screen.queryByLabelText(/Nom du site/)).toBeNull();
    await userEvent.clear(screen.getByLabelText(/Quartier/));
    await userEvent.click(save);
    expect(await screen.findByText("Fiche enregistrée.")).toBeInTheDocument();
    await userEvent.click(save);
    await waitFor(() => expect(sent.map(item => item.tag)).toEqual(['"1"', '"2"']));
    expect(sent[0]!.body).toEqual({ address: { line: "1 rue des Essais", city: "Douala", location: { latitude: 4, longitude: 9 } }, phone: "+237600000000", email: "contact@exemple.cm", openingHours: site.openingHours });
  });

  it("refuse une plage à l'envers et un e-mail effacé, sans rien envoyer", async () => {
    render(<SaveSite site={{ ...site, openingHours: [{ day: "MONDAY", opensAt: "18:00", closesAt: "08:00" }] }} etag={'"1"'} />);
    const save = screen.getByRole("button", { name: "Enregistrer la fiche" });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.clear(screen.getByLabelText(/E-mail/));
    await userEvent.click(save);
    expect(screen.getByText("Chaque plage doit avoir un début antérieur à sa fin.")).toBeInTheDocument();
    expect(screen.getByText("Indiquez une adresse e-mail valide.")).toBeInTheDocument();
  });
});
