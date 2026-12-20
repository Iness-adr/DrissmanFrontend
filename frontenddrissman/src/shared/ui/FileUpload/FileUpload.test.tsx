import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileUpload } from "./FileUpload";
import { describeAccept, formatBytes, validateFile } from "./validate";

const ACCEPT = ["application/pdf", "image/jpeg", ".png"];
const MAX = 5 * 1024 * 1024;
const rule = { accept: ACCEPT, maxSizeBytes: MAX };

function file(name: string, type: string, size = 1024) {
  return new File([new Uint8Array(size)], name, { type });
}

describe("validateFile", () => {
  it("accepte un type MIME listé", () => {
    expect(validateFile(file("cni.pdf", "application/pdf"), rule)).toBeNull();
  });

  it("accepte par extension quand le type est absent ou inattendu", () => {
    expect(validateFile(file("photo.PNG", ""), rule)).toBeNull();
  });

  it("accepte un joker image/*", () => {
    expect(validateFile(file("a.webp", "image/webp"), { ...rule, accept: ["image/*"] })).toBeNull();
  });

  it("refuse un type non listé", () => {
    expect(validateFile(file("script.exe", "application/x-msdownload"), rule)).toBe("type");
  });

  it("refuse un fichier trop gros, accepte la taille limite exacte", () => {
    expect(validateFile(file("gros.pdf", "application/pdf", MAX + 1), rule)).toBe("size");
    expect(validateFile(file("limite.pdf", "application/pdf", MAX), rule)).toBeNull();
  });

  it("refuse un fichier vide", () => {
    expect(validateFile(file("vide.pdf", "application/pdf", 0), rule)).toBe("empty");
  });
});

describe("formatBytes et describeAccept", () => {
  it("formate en unités françaises", () => {
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 Mo");
    expect(formatBytes(1536 * 1024)).toBe("1.5 Mo");
    expect(formatBytes(800 * 1024)).toBe("800 Ko");
    expect(formatBytes(12)).toBe("12 o");
  });

  it("nomme les formats acceptés", () => {
    expect(describeAccept(ACCEPT)).toBe("PDF, JPG, PNG");
  });
});

describe("FileUpload", () => {
  const user = userEvent.setup({ applyAccept: false });

  it("indique les formats et la taille maximale", () => {
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} onChange={() => undefined} />);
    expect(screen.getByText(/Formats : PDF, JPG, PNG\. Taille maximale : 5 Mo\./)).toBeInTheDocument();
    expect(screen.getByLabelText("Pièce d'identité")).toHaveAttribute("accept", "application/pdf,image/jpeg,.png");
  });

  it("accepte un fichier valide, l'affiche et notifie", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} onChange={onChange} />);
    const pdf = file("cni.pdf", "application/pdf");
    await user.upload(screen.getByLabelText("Pièce d'identité"), pdf);
    expect(onChange).toHaveBeenCalledWith([pdf]);
    expect(screen.getByText("cni.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("refuse un mauvais format avec un message en français et ne notifie pas", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} onChange={onChange} />);
    await user.upload(screen.getByLabelText("Pièce d'identité"), file("virus.exe", "application/x-msdownload"));
    expect(screen.getByRole("alert")).toHaveTextContent("« virus.exe » : format non accepté (formats acceptés : PDF, JPG, PNG).");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("refuse un fichier trop volumineux", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={1024} onChange={onChange} />);
    await user.upload(screen.getByLabelText("Pièce d'identité"), file("gros.pdf", "application/pdf", 2048));
    expect(screen.getByRole("alert")).toHaveTextContent("« gros.pdf » : fichier trop volumineux (1 Ko maximum).");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("en mode multiple, garde les fichiers valides et signale les refusés", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièces" accept={ACCEPT} maxSizeBytes={MAX} multiple onChange={onChange} />);
    const good = file("a.pdf", "application/pdf");
    await user.upload(screen.getByLabelText("Pièces"), [good, file("b.txt", "text/plain")]);
    expect(onChange).toHaveBeenCalledWith([good]);
    expect(screen.getByRole("alert")).toHaveTextContent("b.txt");
  });

  it("respecte maxFiles", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièces" accept={ACCEPT} maxSizeBytes={MAX} multiple maxFiles={1} onChange={onChange} />);
    await user.upload(screen.getByLabelText("Pièces"), [file("a.pdf", "application/pdf"), file("b.pdf", "application/pdf")]);
    expect(onChange.mock.calls.at(-1)?.[0]).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("nombre maximal de fichiers atteint (1)");
  });

  it("accepte un fichier déposé par glisser-déposer", () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} onChange={onChange} />);
    const dropped = file("depose.pdf", "application/pdf");
    fireEvent.drop(screen.getByLabelText("Pièce d'identité").parentElement as HTMLElement, { dataTransfer: { files: [dropped] } });
    expect(onChange).toHaveBeenCalledWith([dropped]);
  });

  it("permet de retirer un fichier au clavier", async () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} onChange={onChange} />);
    await user.upload(screen.getByLabelText("Pièce d'identité"), file("cni.pdf", "application/pdf"));
    screen.getByRole("button", { name: "Retirer cni.pdf" }).focus();
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByText("cni.pdf")).not.toBeInTheDocument();
  });

  it("ignore un dépôt quand il est désactivé", () => {
    const onChange = vi.fn();
    render(<FileUpload label="Pièce d'identité" accept={ACCEPT} maxSizeBytes={MAX} disabled onChange={onChange} />);
    fireEvent.drop(screen.getByLabelText("Pièce d'identité").parentElement as HTMLElement, { dataTransfer: { files: [file("a.pdf", "application/pdf")] } });
    expect(onChange).not.toHaveBeenCalled();
  });
});
