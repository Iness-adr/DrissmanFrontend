import { http, HttpResponse } from "msw";
import { CONTRACT_MOCKS } from "../../src/shared/api/generated/mocks.gen";

/** Chemins fixes avant les chemins à paramètre (« /offers/compare » avant « /offers/:offerId »). */
const ordered = [...CONTRACT_MOCKS].sort((a, b) => a.path.split("{").length - b.path.split("{").length);

/** Un handler par opération MVP, avec la réponse de succès du contrat. */
export const mockHandlers = ordered.map(mock =>
  http[mock.method](`*${mock.path.replace(/\{(\w+)\}/g, ":$1")}`, () => {
    const headers: Record<string, string> = mock.etag ? { ETag: '"1"' } : {};
    if (mock.body !== null) return HttpResponse.json(mock.body as object, { status: mock.status, headers });
    if (mock.contentType) headers["Content-Type"] = mock.contentType;
    return new HttpResponse(mock.contentType ? "exemple" : null, { status: mock.status, headers });
  })
);
