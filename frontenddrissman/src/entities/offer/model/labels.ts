import type { DocumentType, Installment } from "@/shared/api";
import { formatMoney } from "@/shared/lib";

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  IDENTITY_DOCUMENT: "Pièce d’identité",
  MEDICAL_CERTIFICATE: "Certificat médical",
  PHOTO: "Photo d’identité",
  OTHER: "Autre pièce"
};

export const DOCUMENT_TYPES = Object.keys(DOCUMENT_LABELS) as DocumentType[];

export function installmentLabel({ rank, amount, dueDaysAfterSubmission }: Installment): string {
  const due = dueDaysAfterSubmission === 0 ? "à la soumission du dossier" : `${dueDaysAfterSubmission} jours après la soumission`;
  return `Tranche ${rank} : ${formatMoney(amount.amount)}, ${due}`;
}
