import type { Contract } from "@/shared/api";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import { StatusBadge } from "@/shared/ui";

/** Contrat en consultation seule. Les réponses aux avenants sont prévues au semestre 2 : ici, on les liste. */
export function ContractSummary({ contract }: { contract: Contract }) {
  return (
    <div>
      <p>
        Prix total : {formatMoney(contract.totalPrice.amount)}
        {/* maquette-only : absent du contrat officiel (trainingPrice) */}
        {contract.trainingPrice ? ` • Formation : ${formatMoney(contract.trainingPrice.amount)}` : ""} • Frais d’examen : {formatMoney(contract.examFee.amount)}
      </p>
      <p>
        Code : {formatDuration(contract.theoryMinutes)} • Conduite : {formatDuration(contract.practicalMinutes)}
      </p>
      <p>Accepté le {formatDate(contract.acceptedAt)}</p>
      <p>Annulation : {contract.cancellationPolicy}</p>
      {contract.amendments.length > 0 ? (
        <>
          <h3>Avenants</h3>
          <ul>
            {contract.amendments.map(amendment => (
              <li key={amendment.id}>
                {amendment.reason} • nouveau total {formatMoney(amendment.newTotal.amount)} <StatusBadge status={amendment.status} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
