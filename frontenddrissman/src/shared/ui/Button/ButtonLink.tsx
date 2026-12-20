import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/shared/lib";
import styles from "./Button.module.css";

export type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & { variant?: "primary" | "secondary" | "tertiary" };

/** Lien d'apparence « bouton » : une navigation reste un lien (clic droit, nouvel onglet, lecteurs d'écran). */
export function ButtonLink({ variant = "secondary", className, ...rest }: ButtonLinkProps) {
  return <Link {...rest} className={cx(styles.button, styles[variant], styles.link, className)} />;
}
