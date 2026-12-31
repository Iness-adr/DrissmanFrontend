"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, replaceMyPhoto, toApiError } from "@/shared/api";
import { sniffType, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, FileUpload, pageStyles as styles } from "@/shared/ui";

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png"];

type Choice = { file: File; preview: string };

/**
 * replaceMyPhoto – ELV-001. Le contrat ne fixe pas de limite : JPEG ou PNG, 5 Mo, et le contenu du fichier
 * doit correspondre (le nom et le type déclarés ne prouvent rien). Le serveur reste juge.
 */
export function UploadPhoto() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => () => {
    if (choice) URL.revokeObjectURL(choice.preview);
  }, [choice]);

  async function select(file: File | undefined) {
    setState("idle");
    setError(null);
    setInvalid(null);
    setChoice(null);
    if (!file) return;
    const type = sniffType(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
    if (type !== "image/jpeg" && type !== "image/png") {
      setInvalid("Ce fichier n’est pas une image JPEG ou PNG.");
      return;
    }
    setChoice({ file, preview: URL.createObjectURL(file) });
  }

  async function send(file: File) {
    setState("pending");
    setError(null);
    try {
      await replaceMyPhoto({ body: { file } });
      setState("done");
      setChoice(null);
      setOpen(false);
      setRound(current => current + 1);
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  if (!open)
    return (
      <div className={styles.list}>
        <div role="status">{state === "done" ? <p>Photo mise à jour.</p> : null}</div>
        <Button variant="tertiary" disabled={!hydrated} onClick={() => { setState("idle"); setOpen(true); }}>
          Changer la photo
        </Button>
      </div>
    );

  return (
    <div className={styles.list}>
      {error ? <ApiErrorPanel error={error} /> : null}
      <FileUpload key={round} label="Nouvelle photo" accept={PHOTO_TYPES} maxSizeBytes={PHOTO_MAX_BYTES} onChange={files => void select(files[0])} />
      {invalid ? <p role="alert">{invalid}</p> : null}
      {choice ? (
        <>
          {/* URL locale (blob) : next/image ne s'applique pas. */}
          <img src={choice.preview} alt="Aperçu de la nouvelle photo" width={128} height={128} />
          <Button variant="secondary" loading={state === "pending"} onClick={() => void send(choice.file)}>
            Envoyer la photo
          </Button>
        </>
      ) : null}
      <Button variant="tertiary" disabled={state === "pending"} onClick={() => { void select(undefined); setOpen(false); }}>
        Annuler
      </Button>
    </div>
  );
}
