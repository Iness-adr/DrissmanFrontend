"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiError, createRoleAssignment, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, Select, pageStyles as styles } from "@/shared/ui";

type PlatformRole = "SUPER_GERANT" | "SUPER_ADMIN";

/** createRoleAssignment – ADM-002. */
export function AddRole() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<PlatformRole>("SUPER_GERANT");
  const [organizationId, setOrganizationId] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const isUuid = (value: string) => z.guid().safeParse(value.trim()).success;
    const next = {
      ...(isUuid(userId) ? {} : { userId: "Identifiant attendu au format UUID." }),
      ...(role === "SUPER_GERANT" && !isUuid(organizationId) ? { organizationId: "Identifiant attendu au format UUID." } : {}),
      ...(reason.trim() ? {} : { reason: "Indiquez le motif." })
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setState("pending");
    setError(null);
    try {
      await createRoleAssignment({ body: { userId: userId.trim(), role, reason: reason.trim(), ...(role === "SUPER_GERANT" ? { organizationId: organizationId.trim() } : {}) } });
      setState("done");
      setUserId("");
      setOrganizationId("");
      setReason("");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Attribuer un rôle">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {state === "done" ? <p role="status">Rôle attribué.</p> : null}
      <Field label="Identifiant du compte" required value={userId} error={errors.userId} onChange={event => setUserId(event.target.value)} />
      <Select
        label="Rôle"
        value={role}
        onChange={event => setRole(event.target.value as PlatformRole)}
        options={[
          { value: "SUPER_GERANT", label: "Super-gérant" },
          { value: "SUPER_ADMIN", label: "Super-administrateur" }
        ]}
      />
      {role === "SUPER_GERANT" ? <Field label="Identifiant de l’auto-école" required value={organizationId} error={errors.organizationId} onChange={event => setOrganizationId(event.target.value)} /> : null}
      <Field label="Motif" required value={reason} error={errors.reason} onChange={event => setReason(event.target.value)} />
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Attribuer le rôle
      </Button>
    </form>
  );
}
