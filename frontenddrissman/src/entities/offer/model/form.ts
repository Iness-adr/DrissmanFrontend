import type { DocumentType, Offer, OfferInput } from "@/shared/api";
import { doualaToIso, isoToDouala } from "@/shared/lib";

export type InstallmentValues = { amount: string; days: string };

export type OfferFormValues = {
  name: string;
  licenceCategory: OfferInput["licenceCategory"];
  trainingPrice: string;
  examFee: string;
  theoryHours: string;
  practicalHours: string;
  includedServices: string;
  excludedServices: string;
  cancellationPolicy: string;
  lateDeduction: string;
  refundPolicy: string;
  validFrom: string;
  validUntil: string;
  capacity: string;
  installments: InstallmentValues[];
  /** Pièces demandées en plus de la liste de base du permis. */
  additionalDocuments: DocumentType[];
};

export type OfferFormErrors = Partial<Record<keyof OfferFormValues, string>>;

const lines = (value: string) => value.split("\n").map(line => line.trim()).filter(Boolean);
const integer = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value.trim()) : null);
const money = (amount: number) => ({ amount, currency: "XAF" as const });

export function emptyOfferValues(): OfferFormValues {
  return { name: "", licenceCategory: "B", trainingPrice: "", examFee: "0", theoryHours: "20", practicalHours: "20", includedServices: "", excludedServices: "", cancellationPolicy: "", lateDeduction: "0", refundPolicy: "", validFrom: "", validUntil: "", capacity: "", installments: [{ amount: "", days: "0" }], additionalDocuments: [] };
}

export function offerToValues(offer: Offer): OfferFormValues {
  return {
    name: offer.name,
    licenceCategory: offer.licenceCategory,
    trainingPrice: String(offer.trainingPrice.amount),
    examFee: String(offer.examFee.amount),
    theoryHours: String(offer.theoryMinutes / 60),
    practicalHours: String(offer.practicalMinutes / 60),
    includedServices: offer.includedServices.join("\n"),
    excludedServices: offer.excludedServices.join("\n"),
    cancellationPolicy: offer.cancellationPolicy,
    lateDeduction: String(offer.lateCancellationDeductionPercent),
    refundPolicy: offer.refundPolicy,
    validFrom: isoToDouala(offer.validFrom).date,
    validUntil: isoToDouala(offer.validUntil).date,
    capacity: offer.capacity === undefined ? "" : String(offer.capacity),
    installments: offer.installments.map(item => ({ amount: String(item.amount.amount), days: String(item.dueDaysAfterSubmission) })),
    additionalDocuments: offer.additionalDocuments ?? []
  };
}

/** Total affiché pendant la saisie : formation + frais d'examen. Le serveur fait le calcul qui compte. */
export function offerTotal({ trainingPrice, examFee }: Pick<OfferFormValues, "trainingPrice" | "examFee">): number {
  return (integer(trainingPrice) ?? 0) + (integer(examFee) ?? 0);
}

/** Somme des échéances saisies ; les champs vides ou invalides comptent pour 0. */
export function installmentsTotal(installments: InstallmentValues[]): number {
  return installments.reduce((total, item) => total + (integer(item.amount) ?? 0), 0);
}

/**
 * Contrôles de saisie avant envoi ; le serveur reste juge. `previous` conserve le champ du contrat que
 * le formulaire ne montre pas (taxe).
 */
export function parseOffer(values: OfferFormValues, previous?: Offer): { input: OfferInput; errors: null } | { input: null; errors: OfferFormErrors } {
  const errors: OfferFormErrors = {};
  const number = (key: "trainingPrice" | "examFee" | "lateDeduction") => {
    const parsed = integer(values[key]);
    if (parsed === null) errors[key] = "Saisissez un nombre entier.";
    return parsed ?? 0;
  };
  const hours = (key: "theoryHours" | "practicalHours") => {
    const minutes = Math.round(Number(values[key].replace(",", ".")) * 60);
    if (!values[key].trim() || !Number.isInteger(minutes) || minutes < 0) errors[key] = "Saisissez un nombre d’heures.";
    return minutes;
  };
  const trainingPrice = number("trainingPrice");
  const examFee = number("examFee");
  const lateDeduction = number("lateDeduction");
  const theoryMinutes = hours("theoryHours");
  const practicalMinutes = hours("practicalHours");
  for (const key of ["name", "cancellationPolicy", "refundPolicy"] as const) if (!values[key].trim()) errors[key] = "Ce champ est obligatoire.";
  if (lateDeduction > 100) errors.lateDeduction = "Entre 0 et 100.";
  if (!values.validFrom) errors.validFrom = "Indiquez la date de début.";
  if (!values.validUntil) errors.validUntil = "Indiquez la date de fin.";
  else if (values.validFrom && values.validUntil < values.validFrom) errors.validUntil = "La fin doit suivre le début.";
  if (values.installments.some(item => integer(item.amount) === null || integer(item.days) === null)) errors.installments = "Chaque échéance demande un montant et un délai en jours.";
  else if (!errors.trainingPrice && !errors.examFee && installmentsTotal(values.installments) !== offerTotal(values)) errors.installments = "La somme des échéances doit être égale au prix total.";
  const capacity = values.capacity.trim() ? integer(values.capacity) : undefined;
  if (capacity === null) errors.capacity = "Saisissez un nombre entier.";

  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    errors: null,
    input: {
      name: values.name.trim(),
      licenceCategory: values.licenceCategory,
      trainingPrice: money(trainingPrice),
      examFee: money(examFee),
      theoryMinutes,
      practicalMinutes,
      includedServices: lines(values.includedServices),
      excludedServices: lines(values.excludedServices),
      cancellationPolicy: values.cancellationPolicy.trim(),
      lateCancellationDeductionPercent: lateDeduction,
      refundPolicy: values.refundPolicy.trim(),
      installments: values.installments.map((item, index) => ({ rank: index + 1, amount: money(Number(item.amount)), dueDaysAfterSubmission: Number(item.days) })),
      validFrom: doualaToIso(values.validFrom, "00:00"),
      validUntil: doualaToIso(values.validUntil, "23:59"),
      ...(capacity === undefined || capacity === null ? {} : { capacity }),
      ...(previous?.taxAmount ? { taxAmount: previous.taxAmount } : {}),
      additionalDocuments: values.additionalDocuments
    }
  };
}
