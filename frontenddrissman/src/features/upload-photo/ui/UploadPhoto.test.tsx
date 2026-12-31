import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import { PHOTO_MAX_BYTES, UploadPhoto } from "./UploadPhoto";

// jsdom ne sait pas envoyer un fichier en multipart : l'appel généré est simulé ; l'envoi réel est couvert en e2e.
const replaceMyPhoto = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api", async load => ({ ...(await load<typeof import("@/shared/api")>()), replaceMyPhoto }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
beforeAll(() => {
  URL.createObjectURL = () => "blob:apercu";
  URL.revokeObjectURL = () => undefined;
});

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const input = () => screen.getByLabelText("Nouvelle photo");
const sendButton = () => screen.queryByRole("button", { name: "Envoyer la photo" });

async function open() {
  render(<UploadPhoto />);
  expect(screen.queryByLabelText("Nouvelle photo")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Changer la photo" }));
}

describe("UploadPhoto", () => {
  it("refuse un fichier qui se dit PNG sans l'être", async () => {
    await open();
    await userEvent.upload(input(), new File(["<html>"], "photo.png", { type: "image/png" }));
    expect(await screen.findByText("Ce fichier n’est pas une image JPEG ou PNG.")).toBeInTheDocument();
    expect(sendButton()).toBeNull();
  });

  it("refuse un fichier trop lourd", async () => {
    await open();
    await userEvent.upload(input(), new File([new Uint8Array(PHOTO_MAX_BYTES + 1)], "grande.png", { type: "image/png" }));
    expect(screen.getByRole("alert")).toHaveTextContent("grande.png");
    expect(sendButton()).toBeNull();
  });

  it("montre un aperçu, puis envoie ; une erreur est affichée en français", async () => {
    replaceMyPhoto.mockRejectedValueOnce(new ApiError(502)).mockResolvedValue({ data: {} });
    await open();
    await userEvent.upload(input(), new File([PNG], "moi.png", { type: "image/png" }));
    await userEvent.click(await screen.findByRole("button", { name: "Envoyer la photo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("momentanément indisponible");
    await userEvent.click(screen.getByRole("button", { name: "Envoyer la photo" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Photo mise à jour."));
    expect(replaceMyPhoto.mock.lastCall?.[0].body.file.name).toBe("moi.png");
  });
});
