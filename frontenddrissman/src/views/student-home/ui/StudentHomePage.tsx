import Link from "next/link";
import { getEnrollmentContract } from "@/entities/contract/server";
import { EnrollmentBadges } from "@/entities/enrollment";
import { getMyEnrollments } from "@/entities/enrollment/server";
import { LessonCard } from "@/entities/lesson";
import { getMyLessons } from "@/entities/lesson/server";
import { SETTLEMENT_LABELS, settlementState } from "@/entities/payment";
import { getAccount } from "@/entities/payment/server";
import { QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import type { Enrollment } from "@/shared/api";
import { formatCalendarDate, formatMoney } from "@/shared/lib";
import { ButtonLink, EmptyState, pageStyles as styles } from "@/shared/ui";
import { DashboardBlock } from "@/widgets/student-dashboard";

/** Inscription affichée : la plus récente ACTIVE, sinon la plus récente (la liste arrive triée du plus récent). */
export function pickEnrollment(enrollments: Enrollment[]): Enrollment | undefined {
  return enrollments.find(enrollment => enrollment.status === "ACTIVE") ?? enrollments[0];
}

type Safe<T> = { ok: true; data: T } | { ok: false };
async function safe<T>(promise: Promise<T>): Promise<Safe<T>> {
  try {
    return { ok: true, data: await promise };
  } catch {
    return { ok: false };
  }
}

export async function StudentHomePage() {
  const enrollments = (await getMyEnrollments(0)).items;
  const enrollment = pickEnrollment(enrollments);

  if (!enrollment) {
    return (
      <div className={styles.page}>
        <h1>Mon espace</h1>
        <EmptyState title="Aucune inscription pour le moment" description="Choisissez une auto-école et une offre pour commencer votre formation." action={<ButtonLink href="/sites" variant="primary">Chercher une auto-école</ButtonLink>} />
      </div>
    );
  }

  const submitted = enrollment.status !== "DRAFT";
  const active = enrollment.status === "ACTIVE";
  const [quotas, account, lessons, contract] = await Promise.all([
    active ? safe(getEnrollmentQuotas(enrollment.id)) : null,
    submitted ? safe(getAccount(enrollment.id)) : null,
    safe(getMyLessons({ days: 60, page: 0, size: 1 })),
    submitted ? safe(getEnrollmentContract(enrollment.id)) : null
  ]);
  const nextLesson = lessons.ok ? lessons.data.items[0] : undefined;
  const nextInstallment = account?.ok ? [...account.data.installments].sort((a, b) => a.rank - b.rank).find(item => item.status !== "PAID") : undefined;

  return (
    <div className={styles.page}>
      <h1>Mon espace</h1>
      <section className={styles.panel} aria-labelledby="inscription">
        <h2 id="inscription">Permis {enrollment.licenceCategory}</h2>
        <EnrollmentBadges enrollment={enrollment} />
        <p>
          <Link href={`/eleve/inscriptions/${enrollment.id}`}>Suivre mon dossier</Link>
          {enrollments.length > 1 ? (
            <>
              {" "}• <Link href="/eleve/inscriptions">Toutes mes inscriptions ({enrollments.length})</Link>
            </>
          ) : null}
        </p>
      </section>

      <div className={styles.grid}>
        <DashboardBlock id="prochaine-seance" title="Prochaine séance" href="/eleve/planning" hrefLabel="Mon planning" failed={!lessons.ok} empty={lessons.ok && !nextLesson ? { title: "Aucune séance planifiée", description: "Le gérant de votre auto-école planifie vos séances." } : undefined}>
          {nextLesson ? <LessonCard lesson={nextLesson} href={`/eleve/planning/${nextLesson.id}`} /> : null}
        </DashboardBlock>

        <DashboardBlock id="quotas" title="Mes minutes" failed={quotas ? !quotas.ok : false} empty={!active ? { title: "Minutes disponibles après l’activation", description: "Vos minutes de code et de conduite sont créditées à l’activation de votre inscription." } : undefined}>
          {quotas?.ok ? (
            <>
              <QuotaGauge label="Code" balance={quotas.data.theory} />
              <QuotaGauge label="Conduite" balance={quotas.data.practice} />
            </>
          ) : null}
        </DashboardBlock>

        <DashboardBlock id="echeance" title="Mon échéancier" href="/eleve/paiements" hrefLabel="Paiements" failed={account ? !account.ok : false} empty={!submitted ? { title: "Échéancier après la soumission", description: "Soumettez votre dossier pour voir vos échéances." } : undefined}>
          {account?.ok ? (
            <>
              <p>
                {SETTLEMENT_LABELS[settlementState(account.data.installments)]} • Reste à payer : {formatMoney(account.data.balance.amount)}
              </p>
              {nextInstallment ? (
                <p>
                  Prochaine échéance : {formatMoney(nextInstallment.amount.amount)} avant le {formatCalendarDate(nextInstallment.dueDate)}
                </p>
              ) : (
                <p>Toutes les échéances sont payées.</p>
              )}
              {nextInstallment ? <ButtonLink href={`/eleve/inscriptions/${enrollment.id}`} variant="secondary">Payer mon échéance</ButtonLink> : null}
            </>
          ) : null}
        </DashboardBlock>

        {submitted ? (
          <DashboardBlock id="contrat" title="Mon contrat" failed={contract ? !contract.ok : false}>
            {contract?.ok ? (
              <p>
                Contrat accepté • {formatMoney(contract.data.totalPrice.amount)} • <Link href={`/eleve/inscriptions/${enrollment.id}#contrat`}>Consulter</Link>
              </p>
            ) : null}
          </DashboardBlock>
        ) : null}
      </div>
    </div>
  );
}
