export type FileRule = {
  /** Types acceptés : type MIME (« application/pdf », « image/* ») ou extension (« .pdf »). */
  accept: string[];
  /** Taille maximale d'un fichier, en octets. */
  maxSizeBytes: number;
};

export type FileProblem = "type" | "size" | "empty";

const KNOWN_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/*": "images",
  "image/webp": "WebP"
};

/** « 5 Mo », « 800 Ko » : unités françaises, base 1024 comme les explorateurs de fichiers. */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${Number((bytes / (1024 * 1024)).toFixed(1))} Mo`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${bytes} o`;
}

/** Libellé lisible d'une règle d'acceptation : « PDF, JPG, PNG ». */
export function describeAccept(accept: string[]): string {
  return accept.map(entry => KNOWN_LABELS[entry.toLowerCase()] ?? entry.replace(/^\./, "").toUpperCase()).join(", ");
}

function matchesAccept(file: File, accept: string[]): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some(rawEntry => {
    const entry = rawEntry.trim().toLowerCase();
    if (entry.startsWith(".")) return name.endsWith(entry);
    if (entry.endsWith("/*")) return type.startsWith(entry.slice(0, -1));
    return type === entry;
  });
}

/** Contrôle un fichier choisi par l'utilisateur. Retourne le problème, ou null si le fichier est valide. */
export function validateFile(file: File, rule: FileRule): FileProblem | null {
  if (!matchesAccept(file, rule.accept)) return "type";
  if (file.size === 0) return "empty";
  if (file.size > rule.maxSizeBytes) return "size";
  return null;
}

/** Message en français pour l'utilisateur ; ne contient que le nom du fichier et la règle, jamais de détail technique. */
export function problemMessage(file: File, problem: FileProblem, rule: FileRule): string {
  switch (problem) {
    case "type":
      return `« ${file.name} » : format non accepté (formats acceptés : ${describeAccept(rule.accept)}).`;
    case "size":
      return `« ${file.name} » : fichier trop volumineux (${formatBytes(rule.maxSizeBytes)} maximum).`;
    case "empty":
      return `« ${file.name} » : le fichier est vide.`;
  }
}
