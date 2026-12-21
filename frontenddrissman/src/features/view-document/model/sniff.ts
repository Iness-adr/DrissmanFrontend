/**
 * Le contrat renvoie les pièces en `octet-stream` : on reconnaît le format à ses premiers octets, jamais au nom
 * du fichier. Seuls PDF, JPEG et PNG sont affichés ; tout le reste (HTML, SVG…) est seulement téléchargeable.
 */
export type ViewableType = "application/pdf" | "image/jpeg" | "image/png";

const SIGNATURES: [ViewableType, number[]][] = [
  ["application/pdf", [0x25, 0x50, 0x44, 0x46]],
  ["image/jpeg", [0xff, 0xd8, 0xff]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]]
];

export function sniffType(bytes: Uint8Array): ViewableType | null {
  return SIGNATURES.find(([, signature]) => signature.every((byte, index) => bytes[index] === byte))?.[0] ?? null;
}
