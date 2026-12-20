// @vitest-environment node
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it, vi } from "vitest";

// Le premier appel à ESLint charge tout le projet : il dépasse parfois les 5 s par défaut.
vi.setConfig({ testTimeout: 60_000 });

// Preuve que les règles de CLAUDE.md §3 font échouer le lint : chaque cas lint un fichier virtuel
// (rien n'est écrit sur le disque) qui importe la vraie tranche src/features/home.
let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint({ cwd: process.cwd(), overrideConfigFile: "eslint.config.mjs" });
}, 60_000);

async function lint(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages ?? [];
}

function ruleIds(messages: { ruleId: string | null }[]) {
  return messages.map(message => message.ruleId);
}

describe("frontières FSD (eslint-plugin-boundaries)", () => {
  it("accepte une vue qui importe une feature par son index", async () => {
    const messages = await lint('import { KernelStatusCard } from "@/features/home";\nexport const X = KernelStatusCard;\n', "src/views/demo/index.ts");
    expect(messages).toEqual([]);
  });

  it("refuse un import entre deux features", async () => {
    const messages = await lint('import { KernelStatusCard } from "@/features/home";\nexport const X = KernelStatusCard;\n', "src/features/other/index.ts");
    expect(ruleIds(messages)).toContain("boundaries/dependencies");
  });

  it("refuse qu'une entité importe une feature (import vers le haut)", async () => {
    const messages = await lint('import { KernelStatusCard } from "@/features/home";\nexport const X = KernelStatusCard;\n', "src/entities/demo/index.ts");
    expect(ruleIds(messages)).toContain("boundaries/dependencies");
  });

  it("refuse qu'un segment shared importe une feature", async () => {
    const messages = await lint('import { KernelStatusCard } from "@/features/home";\nexport const X = KernelStatusCard;\n', "src/shared/ui/index.ts");
    expect(ruleIds(messages)).toContain("boundaries/dependencies");
  });

  it("refuse un import qui contourne l'index.ts d'une tranche", async () => {
    const messages = await lint('import { KernelStatusCard } from "@/features/home/KernelStatusCard";\nexport const X = KernelStatusCard;\n', "src/views/demo/index.ts");
    expect(ruleIds(messages)).toContain("boundaries/entry-point");
  });

  it("n'accepte pas qu'un commentaire de désactivation contourne une frontière", async () => {
    const code = '// eslint-disable-next-line boundaries/dependencies\nimport { KernelStatusCard } from "@/features/home";\nexport const X = KernelStatusCard;\n';
    const messages = await lint(code, "src/entities/demo/index.ts");
    expect(ruleIds(messages)).toContain("boundaries/dependencies");
  });

  it("refuse `any` et `@ts-ignore`", async () => {
    const messages = await lint("export const value: any = 1;\n// @ts-ignore\nexport const other: number = 'a';\n", "src/shared/lib/index.ts");
    expect(ruleIds(messages)).toEqual(expect.arrayContaining(["@typescript-eslint/no-explicit-any", "@typescript-eslint/ban-ts-comment"]));
  });
});
