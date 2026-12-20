// uploadEnrollmentDocument – ELV-005 (un nouveau dépôt du même type crée une nouvelle version ; pas d'Idempotency-Key)
import { uploadEnrollmentDocument, type DocumentType } from "@/shared/api";

export async function uploadDocument(enrollmentId: string, documentType: DocumentType, file: File) {
  return (await uploadEnrollmentDocument({ path: { enrollmentId }, body: { file, documentType } })).data;
}
