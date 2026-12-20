import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { EnrollmentDocument } from "@/shared/api";
import { DocumentChecklist, latestByType } from "./DocumentChecklist";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const doc = (version: number, status: EnrollmentDocument["status"], extra: Partial<EnrollmentDocument> = {}): EnrollmentDocument => ({
  id: `d${version}`,
  documentType: "MEDICAL_CERTIFICATE",
  versionNumber: version,
  fileName: `certificat-v${version}.pdf`,
  status,
  uploadedAt: "2026-12-20T10:00:00Z",
  ...extra
});

describe("DocumentChecklist", () => {
  it("retient la version la plus récente de chaque type", () => {
    expect(latestByType([doc(1, "REFUSED"), doc(2, "PENDING")]).get("MEDICAL_CERTIFICATE")?.versionNumber).toBe(2);
  });

  it("liste les pièces exigées, le motif de refus et propose le remplacement", () => {
    render(<DocumentChecklist enrollmentId="e1" required={["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE"]} documents={[doc(1, "REFUSED", { rejectionReason: "Document illisible" })]} editable />);
    expect(screen.getByText("Non déposée")).toBeInTheDocument();
    expect(screen.getByText("Motif du refus : Document illisible")).toBeInTheDocument();
    expect(screen.getByText("Remplacer : Certificat médical")).toBeInTheDocument();
    expect(screen.getByText("Déposer : Pièce d’identité")).toBeInTheDocument();
  });

  it("ne propose aucun dépôt quand le dossier n'est plus modifiable", () => {
    render(<DocumentChecklist enrollmentId="e1" required={["IDENTITY_DOCUMENT"]} documents={[]} editable={false} />);
    expect(screen.queryByText(/Déposer/)).not.toBeInTheDocument();
  });
});
