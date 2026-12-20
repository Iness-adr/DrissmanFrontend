import { z } from "zod";
import type { PaymentMethod } from "@/shared/api";

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "ORANGE_MONEY", label: "Orange Money" },
  { value: "MTN_MOBILE_MONEY", label: "MTN Mobile Money" },
  { value: "CARD", label: "Carte bancaire" }
];

export function needsPhone(method: PaymentMethod): boolean {
  return method !== "CARD";
}

/** Numéro mobile camerounais : 9 chiffres commençant par 6, avec ou sans l'indicatif 237. */
const PHONE = /^(?:\+?237)?(6\d{8})$/;

/** Numéro tel qu'envoyé : chiffres seulement, avec l'indicatif. `null` si invalide. */
export function normalizePhone(input: string): string | null {
  const match = PHONE.exec(input.replace(/[\s.-]/g, ""));
  return match?.[1] ? `237${match[1]}` : null;
}

export const paymentFormSchema = z
  .object({
    method: z.enum(["ORANGE_MONEY", "MTN_MOBILE_MONEY", "CARD"]),
    phone: z.string().optional()
  })
  .superRefine((value, context) => {
    if (needsPhone(value.method) && !normalizePhone(value.phone ?? "")) {
      context.addIssue({ code: "custom", path: ["phone"], message: "Saisissez un numéro mobile camerounais valide (9 chiffres, par exemple 6 12 34 56 78)." });
    }
  });

/**
 * Seule une adresse sûre reçoit la redirection : https, ou boucle locale hors production
 * (faux fournisseur des tests). Tout le reste est ignoré : jamais de `javascript:` ni d'adresse inconnue.
 */
export function safeRedirectUrl(url: string | undefined, allowLocal: boolean): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") return parsed.href;
    if (allowLocal && parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) return parsed.href;
  } catch {
    // adresse mal formée
  }
  return null;
}
