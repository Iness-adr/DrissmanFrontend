import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../../tests/mocks/server";
import { EditProfile } from "./EditProfile";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const profile = { userId: "u", firstName: "Awa", lastName: "Test", email: "awa@example.org" };

describe("EditProfile", () => {
  it("exige le prénom, puis envoie seulement les champs modifiables", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch("*/api/v1/me/profile", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(profile);
      })
    );
    render(<EditProfile profile={profile} />);
    const save = screen.getByRole("button", { name: "Enregistrer" });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.clear(screen.getByLabelText(/Prénom/));
    await userEvent.click(save);
    expect(screen.getByText("Indiquez votre prénom.")).toBeInTheDocument();
    expect(bodies).toEqual([]);
    await userEvent.type(screen.getByLabelText(/Prénom/), "Ama");
    await userEvent.click(save);
    await waitFor(() => expect(bodies).toEqual([{ firstName: "Ama", lastName: "Test", phone: "" }]));
  });
});
