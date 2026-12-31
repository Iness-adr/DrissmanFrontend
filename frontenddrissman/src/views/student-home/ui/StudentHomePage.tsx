import { CalendarDays, CircleCheck, Clock, FolderCheck, Hourglass, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getEnrollmentContract } from "@/entities/contract/server";
import { EnrollmentBadges } from "@/entities/enrollment";
import { getMyEnrollments } from "@/entities/enrollment/server";
import { SkillRadar } from "@/entities/evaluation";
import { getLatestEvaluation } from "@/entities/evaluation/server";
import { LessonCard } from "@/entities/lesson";
import { getMyLessons } from "@/entities/lesson/server";
import { SETTLEMENT_LABELS, settlementState } from "@/entities/payment";
import { getAccount, getRecentPayments } from "@/entities/payment/server";
import { completionPercent, QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import type { Enrollment } from "@/shared/api";
import { getSessionContext } from "@/shared/auth";
import { formatCalendarDate, formatDuration, formatMoney, formatSlot } from "@/shared/lib";
import { ButtonLink, EmptyState, ProgressRing } from "@/shared/ui";
import { DashboardBlock } from "@/widgets/student-dashboard";
import styles from "./StudentHomePage.module.css";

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
  const [context, list] = await Promise.all([getSessionContext(), getMyEnrollments(0)]);
  const enrollments = list.items;
  const enrollment = pickEnrollment(enrollments);

  const greeting = (
    <header className={styles.banner}>
      <div>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Voici l’état de votre parcours.</p>
        {enrollment ? <EnrollmentBadges enrollment={enrollment} /> : null}
      </div>
    </header>
  );

  if (!enrollment) {
    return (
      <div className={styles.dashboard}>
        {greeting}
        <EmptyState title="Aucune inscription pour le moment" description="Choisissez une auto-école et une offre pour commencer votre formation." action={<ButtonLink href="/sites" variant="primary">Chercher une auto-école</ButtonLink>} />
      </div>
    );
  }

  const submitted = enrollment.status !== "DRAFT";
  const active = enrollment.status === "ACTIVE";
  const refused = enrollment.status === "REFUSED";
  const [quotas, account, payments, lessons, contract, evaluation] = await Promise.all([
    active ? safe(getEnrollmentQuotas(enrollment.id)) : null,
    submitted ? safe(getAccount(enrollment.id)) : null,
    submitted ? safe(getRecentPayments(enrollment.id)) : null,
    safe(getMyLessons({ days: 60, page: 0, size: 1 })),
    submitted ? safe(getEnrollmentContract(enrollment.id)) : null,
    active ? safe(getLatestEvaluation(enrollment.id)) : null
  ]);
  const nextLesson = lessons.ok ? lessons.data.items[0] : undefined;
  const installments = account?.ok ? [...account.data.installments].sort((a, b) => a.rank - b.rank) : [];
  const nextInstallment = installments.find(item => item.status !== "PAID");
  const pendingPayment = payments?.ok ? payments.data.some(payment => payment.status === "PENDING") : false;
  const hours = quotas?.ok ? quotas.data : null;
  const tracking = `/eleve/inscriptions/${enrollment.id}`;

  return (
    <div className={styles.dashboard}>
      {greeting}

      <ul className={styles.stats}>
        <li>
          <FolderCheck size={28} aria-hidden="true" focusable="false" />
          <div>
            <p>Permis {enrollment.licenceCategory}</p>
            <Link href={tracking}>Suivre mon dossier</Link>
            {enrollments.length > 1 ? <Link href="/eleve/inscriptions">Toutes mes inscriptions ({enrollments.length})</Link> : null}
          </div>
        </li>
        <li>
          <CalendarDays size={28} aria-hidden="true" focusable="false" />
          <div>
            <p>Prochain cours</p>
            <strong>{nextLesson ? formatSlot(nextLesson) : "Aucun pour le moment"}</strong>
          </div>
        </li>
        <li>
          <Clock size={28} aria-hidden="true" focusable="false" />
          <div>
            <p>Heures restantes</p>
            <strong>{hours ? `${formatDuration(hours.theory.remainingMinutes + hours.practice.remainingMinutes)} sur ${formatDuration(hours.theory.purchasedMinutes + hours.practice.purchasedMinutes)}` : "Après l’activation"}</strong>
          </div>
        </li>
        <li className={pendingPayment ? styles.warning : undefined}>
          {pendingPayment ? <Hourglass size={28} aria-hidden="true" focusable="false" /> : <Wallet size={28} aria-hidden="true" focusable="false" />}
          <div>
            <p>Paiement</p>
            <strong>{refused ? "Rien à payer" : pendingPayment ? "En attente de confirmation" : account?.ok ? SETTLEMENT_LABELS[settlementState(account.data.installments)] : submitted ? "Indisponible" : "Après la soumission"}</strong>
          </div>
        </li>
      </ul>

      <div className={styles.blocks}>
        <DashboardBlock id="progression" title="Ma progression" failed={quotas ? !quotas.ok : false} empty={!active ? { title: "Minutes disponibles après l’activation", description: "Vos minutes de code et de conduite sont créditées à l’activation de votre inscription." } : undefined}>
          {hours ? (
            <>
              <ProgressRing value={completionPercent(hours.theory, hours.practice)} label="Heures effectuées" />
              <QuotaGauge label="Code" balance={hours.theory} />
              <QuotaGauge label="Conduite" balance={hours.practice} />
            </>
          ) : null}
        </DashboardBlock>

        <DashboardBlock id="competences" title="Mon radar de compétences" failed={evaluation ? !evaluation.ok : false} empty={evaluation?.ok && evaluation.data ? undefined : { title: "Pas encore d’évaluation", description: "Vos notes apparaissent après une séance évaluée par votre moniteur." }}>
          {evaluation?.ok && evaluation.data ? <SkillRadar evaluation={evaluation.data} /> : null}
        </DashboardBlock>

        <DashboardBlock id="echeance" title="Mon échéancier" href="/eleve/paiements" hrefLabel="Paiements" failed={account ? !account.ok : false} empty={!submitted ? { title: "Échéancier après la soumission", description: "Soumettez votre dossier pour voir vos échéances." } : refused ? { title: "Inscription refusée", description: "Le motif et le remboursement éventuel sont dans le suivi de votre dossier." } : undefined}>
          {account?.ok && !refused ? (
            <>
              <p className={styles.amount}>{formatMoney(account.data.netDue.amount)}</p>
              <p>Reste à payer : {formatMoney(account.data.balance.amount)}</p>
              <ul className={styles.installments}>
                {installments.map(item => (
                  <li key={item.id}>
                    {item.status === "PAID" ? <CircleCheck size={18} aria-hidden="true" focusable="false" className={styles.paid} /> : <Clock size={18} aria-hidden="true" focusable="false" />}
                    <span>
                      {item.rank === 1 ? "1er" : `${item.rank}e`} versement : {formatMoney(item.amount.amount)}
                      <br />
                      {item.status === "PAID" ? "payé" : `à payer avant le ${formatCalendarDate(item.dueDate)}`}
                    </span>
                  </li>
                ))}
              </ul>
              {nextInstallment ? <ButtonLink href={tracking} variant="primary">Payer maintenant</ButtonLink> : <p>Toutes les échéances sont payées.</p>}
            </>
          ) : null}
        </DashboardBlock>

        <DashboardBlock id="prochaine-seance" title="Prochaine séance" href="/eleve/planning" hrefLabel="Mon planning" failed={!lessons.ok} empty={lessons.ok && !nextLesson ? { title: "Aucune séance planifiée", description: "Le gérant de votre auto-école planifie vos séances." } : undefined}>
          {nextLesson ? <LessonCard lesson={nextLesson} href={`/eleve/planning/${nextLesson.id}`} /> : null}
        </DashboardBlock>

        {submitted ? (
          <DashboardBlock id="contrat" title="Mon contrat" failed={contract ? !contract.ok : false}>
            {contract?.ok ? (
              <p>
                Contrat accepté • {formatMoney(contract.data.totalPrice.amount)} • <Link href={`${tracking}#contrat`}>Consulter</Link>
              </p>
            ) : null}
          </DashboardBlock>
        ) : null}

        <figure className={styles.motto}>
          <div>
            <Image src="/images/showcase/car-1.jpg" alt="" fill sizes="(max-width: 48rem) 100vw, 20rem" />
          </div>
          <figcaption>Vers votre permis, pas à pas !</figcaption>
        </figure>
      </div>
    </div>
  );
}
