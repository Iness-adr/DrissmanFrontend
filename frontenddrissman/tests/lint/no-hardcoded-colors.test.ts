// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CLAUDE.md §5 : aucune couleur, police ou rayon écrit en dur. Seul drissman-theme.css (les tokens)
// a le droit de définir des valeurs ; tous les autres fichiers CSS et TSX y font référence par var(--…).
const TOKENS_FILE = join("src", "theme", "drissman-theme.css");

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

function stripComments(css: string) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|lab)\(/;
const NAMED_COLOR = /(?:color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke|box-shadow)\s*:[^;]*\b(?:white|black|red|green|blue|orange|gray|grey|yellow|purple|transparent)\b/i;
const FONT_FAMILY = /font-family\s*:(?!\s*var\()/;

describe("aucune valeur de charte en dur", () => {
  const cssFiles = listFiles("src").filter(file => file.endsWith(".css") && file !== TOKENS_FILE);

  it("trouve des fichiers CSS à contrôler", () => {
    expect(cssFiles.length).toBeGreaterThan(0);
  });

  it.each(cssFiles)("%s n'écrit ni couleur ni police en dur", file => {
    const css = stripComments(readFileSync(file, "utf8"));
    expect(css).not.toMatch(COLOR_LITERAL);
    // Les noms de tokens (var(--color-blue)) ne sont pas des couleurs en dur.
    expect(css.replace(/var\([^)]*\)/g, "var()")).not.toMatch(NAMED_COLOR);
    expect(css).not.toMatch(FONT_FAMILY);
  });

  it("ne met aucune couleur dans les styles en ligne des composants", () => {
    const tsxFiles = listFiles("src").filter(file => file.endsWith(".tsx") && !file.endsWith(".test.tsx"));
    for (const file of tsxFiles) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/style=\{\{[^}]*(#[0-9a-fA-F]{3,8}|rgb\()/);
    }
  });
});
