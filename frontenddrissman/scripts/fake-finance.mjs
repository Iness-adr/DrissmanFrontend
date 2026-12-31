// Comptes du faux backend (développement et tests seulement) : échéanciers, encaissements, commissions et totaux.
// Aucun total n'est enregistré : tout se calcule depuis les inscriptions, les paiements et les séances du monde.

export const money = amount => ({ amount, currency: "XAF" });
export const iso = value => new Date(value).toISOString();
const DAY = 86_400_000;
/**
 * Taux de taxe supposé pour passer du montant encaissé au montant hors taxes. Ni le cahier des charges ni le
 * contrat (« Règle de taxe non définie ») ne le fixent : à confirmer par l'équipe backend (docs/DECISIONS.md).
 */
const ASSUMED_TAX_PERCENT = 19.25;

/** Date du calendrier à Douala (UTC+1, sans heure d'été). */
export const doualaDay = value => iso(Date.parse(value) + 3_600_000).slice(0, 10);
export const today = () => doualaDay(iso(Date.now()));
const sum = (items, amountOf) => items.reduce((total, item) => total + amountOf(item), 0);

// --- Échéancier
/** Échéancier ouvert à la soumission. */
export function openAccount(enrollment, quote, newId) {
  const start = Date.parse(enrollment.submittedAt);
  return {
    enrollmentId: enrollment.id, netDue: quote.total, paid: money(0), adjustments: money(0), balance: quote.total, charges: [],
    installments: quote.installments.map(item => ({ id: newId(item.rank), rank: item.rank, amount: item.amount, dueDate: iso(start + item.dueDaysAfterSubmission * DAY).slice(0, 10), status: "DUE" }))
  };
}

/** Une échéance non payée passe en retard le lendemain de sa date : l'état se déduit du jour, il ne s'enregistre pas. */
const daysLate = installment => (installment.status === "PAID" ? 0 : Math.max(0, Math.round((Date.parse(today()) - Date.parse(installment.dueDate)) / DAY)));
const datedInstallment = installment => (installment.status === "PAID" ? installment : { ...installment, status: daysLate(installment) > 0 ? "OVERDUE" : "DUE" });
/** Compte tel que le lisent l'élève et le gérant. */
export const accountOf = enrollment => ({ ...enrollment.account, installments: enrollment.account.installments.map(datedInstallment) });

export const firstInstallmentPaid = enrollment => enrollment.account.installments.find(item => item.rank === 1).status === "PAID";

/** Enregistre un paiement confirmé : l'échéance est soldée et la commission calculée au taux du jour (RM-SADM-002). */
export function applyPayment(world, enrollment, payment, when = Date.now()) {
  const { account } = enrollment;
  Object.assign(account.installments.find(item => item.id === payment.installmentId), { status: "PAID", paidAt: iso(when) });
  account.paid = money(account.paid.amount + payment.amount.amount);
  account.balance = money(account.balance.amount - payment.amount.amount);
  const schedule = world.schedules.filter(item => Date.parse(item.effectiveFrom) <= when).sort((a, b) => Date.parse(b.effectiveFrom) - Date.parse(a.effectiveFrom) || b.versionNumber - a.versionNumber)[0];
  const gross = payment.amount.amount;
  const netOfTax = Math.round(gross / (1 + ASSUMED_TAX_PERCENT / 100));
  const commission = Math.round((netOfTax * (schedule?.ratePercent ?? 0)) / 100);
  world.commissions.push({ paymentId: payment.id, organizationId: enrollment.organizationId, grossAmount: money(gross), netOfTaxAmount: money(netOfTax), commission: money(commission), organizationNet: money(gross - commission), calculatedAt: iso(when) });
}

/**
 * Remboursement d'un paiement encaissé pour une inscription refusée : un seul par paiement, à l'état « demandé ».
 * Hypothèse (N-09) : montant payé en entier ; la décision et le versement relèvent du lot 10.
 */
export function openRefund(payment, reason, newId, when = Date.now()) {
  if (payment.status === "SUCCEEDED" && !payment.refund) payment.refund = { id: newId(), paymentId: payment.id, amount: payment.amount, reason, status: "REQUESTED", createdAt: iso(when) };
}

// --- Totaux
const enrollmentsOf = (world, siteId) => [...world.enrollments.values()].filter(item => item.siteId === siteId);
const within = (value, { from, to }) => doualaDay(value) >= from && doualaDay(value) <= to;

/** Échéances à venir et en retard d'un site, les plus en retard d'abord. */
export function receivablesOf(world, siteId) {
  return enrollmentsOf(world, siteId)
    .filter(item => item.account && item.status !== "REFUSED")
    .flatMap(({ id: enrollmentId, student, account }) => account.installments.filter(item => item.status !== "PAID").map(item => ({ enrollmentId, student, installment: datedInstallment(item), daysLate: daysLate(item) })))
    .sort((a, b) => b.daysLate - a.daysLate);
}

/** Solde de chaque inscription soumise et non refusée, du plus en retard au moins en retard, puis par nom. */
export function balancesOf(world, siteId) {
  return enrollmentsOf(world, siteId)
    .filter(item => item.account && item.status !== "REFUSED")
    .map(({ id: enrollmentId, student, offerName, licenceCategory, account }) => {
      const open = account.installments.filter(item => item.status !== "PAID").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return { enrollmentId, student, offerName, licenceCategory, netDue: account.netDue, paid: account.paid, balance: account.balance, overdueAmount: money(sum(open.filter(item => daysLate(item) > 0), item => item.amount.amount)), ...(open[0] ? { nextDueDate: open[0].dueDate } : {}) };
    })
    .sort((a, b) => b.overdueAmount.amount - a.overdueAmount.amount || a.student.displayName.localeCompare(b.student.displayName, "fr"));
}

/**
 * Tableau de bord d'un site. Encaissements et séances portent sur la période ; inscriptions actives, dossiers à
 * vérifier et retards donnent la situation du jour.
 */
export function siteFigures(world, siteId, period) {
  const enrollments = enrollmentsOf(world, siteId);
  const paid = new Set(enrollments.flatMap(item => item.payments).map(entry => entry.payment.id));
  const collected = world.commissions.filter(item => paid.has(item.paymentId) && within(item.calculatedAt, period));
  const unsettled = balancesOf(world, siteId).filter(item => item.balance.amount > 0);
  const lessons = status => world.lessons.filter(item => item.siteId === siteId && item.status === status && within(item.startsAt, period)).length;
  return {
    siteId, ...period,
    activeEnrollments: enrollments.filter(item => item.status === "ACTIVE").length,
    pendingFiles: enrollments.filter(item => item.status === "SUBMITTED" && ["PENDING", "UNDER_REVIEW"].includes(item.fileStatus)).length,
    lessonsPlanned: lessons("PLANNED"), lessonsCompleted: lessons("COMPLETED"),
    grossCollected: money(sum(collected, item => item.grossAmount.amount)),
    netCollected: money(sum(collected, item => item.organizationNet.amount)),
    overdueAmount: money(sum(receivablesOf(world, siteId).filter(item => item.daysLate > 0), item => item.installment.amount.amount)),
    unsettledStudents: new Set(unsettled.map(item => item.student.id)).size,
    outstandingAmount: money(sum(unsettled, item => item.balance.amount))
  };
}

/** Tableau de bord d'une auto-école : la somme de ses sites. Pas de taux de réussite, faute de résultats d'examen. */
export function organizationFigures(world, organizationId, period) {
  const sites = world.sites.filter(site => site.organizationId === organizationId).map(site => siteFigures(world, site.id, period));
  const active = [...world.enrollments.values()].filter(item => item.organizationId === organizationId && item.status === "ACTIVE");
  const total = key => money(sum(sites, item => item[key].amount));
  return { organizationId, ...period, activeStudents: new Set(active.map(item => item.student.id)).size, grossCollected: total("grossCollected"), netCollected: total("netCollected"), overdueAmount: total("overdueAmount"), sites };
}

/** Tableau de bord de la plateforme : des totaux, sans nom d'auto-école ni d'élève. */
export function platformFigures(world, period) {
  const transactions = world.commissions.filter(item => within(item.calculatedAt, period));
  return {
    ...period,
    activeOrganizations: world.organizations.filter(item => item.status === "ACTIVE").length,
    activeEnrollments: [...world.enrollments.values()].filter(item => item.status === "ACTIVE").length,
    transactionCount: transactions.length,
    transactionVolume: money(sum(transactions, item => item.grossAmount.amount)),
    commissions: money(sum(transactions, item => item.commission.amount)),
    openDisputes: 0
  };
}
