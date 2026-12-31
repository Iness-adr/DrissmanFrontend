import type { DocumentRequirement, DocumentType, LicenceCode } from "@/shared/api";

/** Liste en vigueur pour chaque permis : la dernière version dont la date d'effet est passée. */
export function documentsInForce(requirements: DocumentRequirement[], now: number): Partial<Record<LicenceCode, DocumentType[]>> {
  const past = requirements.filter(item => Date.parse(item.effectiveFrom) <= now).sort((a, b) => a.versionNumber - b.versionNumber);
  return Object.fromEntries(past.map(item => [item.licenceCategory, item.documents]));
}

/** Listes publiées qui ne s'appliquent pas encore. */
export function upcomingRequirements(requirements: DocumentRequirement[], now: number): DocumentRequirement[] {
  return requirements.filter(item => Date.parse(item.effectiveFrom) > now);
}
