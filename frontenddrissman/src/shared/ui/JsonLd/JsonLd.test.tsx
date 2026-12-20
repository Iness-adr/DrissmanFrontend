import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JsonLd } from "./JsonLd";

describe("JsonLd", () => {
  it("produit un JSON valide qu'aucune valeur ne peut refermer", () => {
    const name = 'Auto "A&B" </script><script>alert(1)</script>';
    const html = renderToStaticMarkup(<JsonLd data={{ name }} />);
    const body = html.replace(/^<script type="application\/ld\+json">/, "").replace(/<\/script>$/, "");
    expect(body).not.toContain("<");
    expect(JSON.parse(body)).toEqual({ name });
  });
});
