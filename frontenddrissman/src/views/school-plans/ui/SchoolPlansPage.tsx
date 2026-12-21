import { CheckCircle2 } from "lucide-react";
import { APPLICATION_STEPS } from "@/entities/organization";
import { getPlans } from "@/entities/organization/server";
import { formatMoney } from "@/shared/lib";
import { Alert, ButtonLink, Stepper } from "@/shared/ui";
import styles from "./SchoolPlansPage.module.css";

/** Étape 1 (maquettes 02, 03, 08) : les forfaits viennent du serveur. */
export async function SchoolPlansPage() {
  const plans = await getPlans();

  return (
    <div className={styles.page}>
      <Stepper steps={APPLICATION_STEPS} current={0} label="Étapes de l’inscription d’une auto-école" horizontal />
      <h1>Choisissez votre forfait</h1>
      <ul className={styles.plans}>
        {plans.map(plan => (
          <li key={plan.code} className={plan.popular ? styles.popular : undefined}>
            {plan.popular ? <span className={styles.badge}>Populaire</span> : null}
            <h2>{plan.name}</h2>
            <p>{plan.tagline}</p>
            <p className={styles.price}>
              <strong>{formatMoney(plan.monthlyPrice.amount)}</strong> par mois
            </p>
            <ul>
              {plan.features.map(feature => (
                <li key={feature}>
                  <CheckCircle2 size={18} aria-hidden="true" focusable="false" />
                  {feature}
                </li>
              ))}
            </ul>
            <ButtonLink href={`/inscription-auto-ecole/forfait/${plan.code}`} variant={plan.popular ? "primary" : "tertiary"} aria-label={`Choisir le forfait ${plan.name}`}>
              Choisir
            </ButtonLink>
          </li>
        ))}
      </ul>
      <Alert variant="info">
        Votre auto-école sera vérifiée après l’envoi de votre demande.
      </Alert>
    </div>
  );
}
