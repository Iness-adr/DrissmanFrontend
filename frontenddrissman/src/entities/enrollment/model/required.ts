import type { DocumentType, EnrollmentDocuments } from "@/shared/api";

const ORDER: DocumentType[] = ["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO", "OTHER"];

/**
 * Pièces exigées pour CE dossier : celles déjà déposées et celles que le serveur dit manquantes. La liste de base du
 * permis ne suffit pas, car l'offre peut en ajouter, et une nouvelle liste ne change pas un dossier déjà ouvert.
 */
export function requiredDocuments({ documents, missing }: Pick<EnrollmentDocuments, "documents" | "missing">): DocumentType[] {
  const types = new Set([...documents.map(item => item.documentType), ...missing]);
  return ORDER.filter(type => types.has(type));
}
