import Link from "next/link";
import { notFound } from "next/navigation";
import { APPLICATION_STEPS } from "@/entities/organization";
import { getPlans } from "@/entities/organization/server";
import { ApplyOrganization } from "@/features/apply-organization";
import { formatMoney } from "@/shared/lib";
import { Stepper } from "@/shared/ui";
import styles from "./SchoolApplicationPage.module.css";

export async function SchoolApplicationPage({ planCode }: { planCode: string }) {
  const plan = (await getPlans()).find(item => item.code === planCode);
  if (!plan) notFound();

  return (
    <div className={styles.page}>
      <Stepper steps={APPLICATION_STEPS} current={1} label="Étapes de l’inscription d’une auto-école" horizontal />
      <h1>Informations de votre auto-école</h1>
      <p>
        Forfait {plan.name} : {formatMoney(plan.monthlyPrice.amount)} par mois. <Link href="/inscription-auto-ecole">Changer de forfait</Link>
      </p>
      <ApplyOrganization planCode={plan.code} />
    </div>
  );
}
