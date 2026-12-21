import { describe, expect, it } from "vitest";
import { sniffType } from "./sniff";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("sniffType", () => {
  it("reconnaît PDF, JPEG et PNG à leurs premiers octets", () => {
    expect(sniffType(bytes("%PDF-1.7"))).toBe("application/pdf");
    expect(sniffType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
  });
  it("n'affiche jamais HTML, SVG ou un fichier vide", () => {
    for (const content of ["<html><script>x</script>", "<svg xmlns='a'/>", "", "GIF89a"]) expect(sniffType(bytes(content))).toBeNull();
  });
});
