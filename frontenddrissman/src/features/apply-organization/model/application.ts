import { z } from "zod";

export const applicationSchema = z.object({
  legalName: z.string().trim().min(1, "Indiquez la raison sociale."),
  tradeName: z.string().trim(),
  approvalNumber: z.string().trim().min(1, "Indiquez le numéro d’agrément."),
  line: z.string().trim().min(1, "Indiquez l’adresse."),
  city: z.string().trim().min(1, "Indiquez la ville."),
  phone: z.string().trim().min(6, "Indiquez un numéro de téléphone."),
  email: z.email("Indiquez une adresse e-mail valide.")
});

export type ApplicationValues = z.input<typeof applicationSchema>;

/** Champs vides ou incorrects, avec le message à afficher sous chacun. */
export function applicationErrors(values: ApplicationValues): Partial<Record<keyof ApplicationValues, string>> {
  const result = applicationSchema.safeParse(values);
  return result.success ? {} : Object.fromEntries(result.error.issues.map(issue => [issue.path[0], issue.message]));
}
