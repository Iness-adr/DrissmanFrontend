import { Skeleton } from "@/shared/ui";

/** Chargement de toute page de l'espace élève (les lectures sont faites par le serveur). */
export default function Loading() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Chargement…
      </p>
      <Skeleton variant="text" width="12rem" height="2rem" />
      <Skeleton variant="rect" width="100%" height="8rem" />
      <Skeleton variant="rect" width="100%" height="8rem" />
    </div>
  );
}
