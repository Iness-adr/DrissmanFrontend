// downloadReceipt – ELV-009 (409 PAYMENT_NOT_SUCCEEDED tant que le paiement n'est pas confirmé)
import { downloadReceipt } from "@/shared/api";

export async function fetchReceipt(paymentId: string): Promise<Blob> {
  return (await downloadReceipt({ path: { paymentId }, parseAs: "blob" })).data as Blob;
}
