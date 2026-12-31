import { describe, expect, it } from "vitest";
import type { EnrollmentDocument } from "@/shared/api";
import { requiredDocuments } from "./required";

const document = (documentType: EnrollmentDocument["documentType"]): EnrollmentDocument => ({ id: documentType, documentType, versionNumber: 1, fileName: "a.pdf", status: "PENDING", uploadedAt: "2026-12-20T10:00:00Z" });

describe("pièces exigées d'un dossier", () => {
  it("réunit les pièces déposées et manquantes, y compris celle ajoutée par l'offre, sans doublon", () => {
    expect(requiredDocuments({ documents: [document("PHOTO"), document("PHOTO")], missing: ["OTHER", "IDENTITY_DOCUMENT"] })).toEqual(["IDENTITY_DOCUMENT", "PHOTO", "OTHER"]);
  });
});
