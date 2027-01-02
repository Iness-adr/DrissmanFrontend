// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// L'espace élève (prompt 8) n'appelle que ces opérations du contrat, toutes de phase MVP.
const ALLOWED = new Set([
  "getMyContext", "listMyEnrollments", "getEnrollment", "listEnrollmentDocuments", "uploadEnrollmentDocument", "listDocumentRequirements",
  "getContract", "getQuotas", "getEnrollmentAccount", "listEnrollmentPayments", "createPayment", "getPayment", "downloadReceipt",
  "listMyLessons", "getLesson", "reportAbsence", "uploadJustification", "getLessonAbsence", "getMyAvailability", "setMyAvailability",
  // tunnel d'inscription (prompt 7)
  "createQuote", "getQuote", "createEnrollment", "submitEnrollment",
  // vitrine publique, utilisée pour l'offre et ses conditions
  "getPublicOffer", "getPublicSite",
  // mode maquette : radar de compétences et étape « Prêt pour l'examen » (APRES_MVP et SEMESTRE_2)
  "listEvaluations", "getExamEligibility"
]);
const ROOTS = ["src/views/student-home", "src/views/my-planning", "src/views/lesson-detail", "src/views/my-availability", "src/views/my-payments", "src/views/my-enrollments", "src/views/enrollment-tracking", "src/features/report-absence", "src/features/pay-installment", "src/features/download-receipt", "src/features/upload-enrollment-document", "src/features/submit-enrollment", "src/entities/evaluation", "src/entities/lesson", "src/entities/quota", "src/entities/contract", "src/entities/payment", "src/entities/enrollment", "src/widgets/payment-history", "src/widgets/payment-schedule", "src/widgets/document-checklist", "src/widgets/student-dashboard"];
const HIDDEN_WORDS = /résultats d.examen|avis d.aptitude/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

const sources = ROOTS.flatMap(files).map(path => ({ path, code: readFileSync(path, "utf8") }));
const sdk = new Set([...readFileSync("src/shared/api/generated/sdk.gen.ts", "utf8").matchAll(/export const (\w+) =/g)].map(match => match[1]!));

describe("espace élève : portée MVP", () => {
  it("n'appelle que des opérations autorisées, et jamais /integrations", () => {
    const offenders: string[] = [];
    for (const { path, code } of sources) {
      for (const [, imports] of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*"@\/shared\/api"/g)) {
        for (const name of imports!.split(",").map(item => item.replace(/\btype\s+/, "").trim())) {
          if (sdk.has(name) && !ALLOWED.has(name)) offenders.push(`${path} : ${name}`);
        }
      }
      if (/\/integrations\//.test(code)) offenders.push(`${path} : /integrations/`);
    }
    expect(offenders).toEqual([]);
  });

  it("ne contient aucun libellé d'une phase suivante", () => {
    expect(sources.filter(({ code }) => HIDDEN_WORDS.test(code)).map(({ path }) => path)).toEqual([]);
  });
});
