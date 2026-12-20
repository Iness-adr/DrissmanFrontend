import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { createIdempotencyIntent, pageQuery } from "@/shared/lib";
import { mockHandlers } from "../../../../tests/mocks/contract";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { ApiError, createPayment, getSite, idempotencyHeaders, ifMatchHeaders, listSiteEnrollments, updateSite, withEtag } from "..";

const ID = "00000000-0000-4000-8000-000000000001";
const payment = (headers: { "Idempotency-Key": string }) =>
  createPayment({ path: { enrollmentId: ID }, body: { installmentId: ID, method: "ORANGE_MONEY" }, headers });

async function failure(call: Promise<unknown>): Promise<ApiError> {
  const error = await call.then(
    () => undefined,
    (reason: unknown) => reason
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe("client d'API", () => {
  it("passe par le BFF, sans en-tête Authorization", async () => {
    let seen: Request | undefined;
    server.use(
      http.get("*/api/v1/sites/:siteId", ({ request }) => {
        seen = request;
        return HttpResponse.json({});
      })
    );
    await getSite({ path: { siteId: ID } });
    expect(new URL(seen!.url).pathname).toBe(`/api/bff/api/v1/sites/${ID}`);
    expect(seen!.headers.has("authorization")).toBe(false);
  });

  it("renvoie la même Idempotency-Key lors d'un double envoi, une autre après renew()", async () => {
    const keys: (string | null)[] = [];
    server.use(
      http.post("*/api/v1/enrollments/:id/payments", ({ request }) => {
        keys.push(request.headers.get("idempotency-key"));
        return HttpResponse.json({}, { status: 201 });
      })
    );
    const intent = createIdempotencyIntent();
    await Promise.all([payment(idempotencyHeaders(intent)), payment(idempotencyHeaders(intent))]);
    intent.renew();
    await payment(idempotencyHeaders(intent));
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("lit l'ETag, l'envoie en If-Match et signale un 412", async () => {
    server.use(...mockHandlers);
    server.use(
      http.get("*/api/v1/sites/:siteId", () => HttpResponse.json({}, { headers: { ETag: '"v1"' } })),
      http.patch("*/api/v1/sites/:siteId", ({ request }) =>
        request.headers.get("if-match") === '"v2"' ? HttpResponse.json({}) : problem(412)
      )
    );
    const { etag } = await withEtag(getSite({ path: { siteId: ID } }));
    expect(etag).toBe('"v1"');
    const error = await failure(updateSite({ path: { siteId: ID }, body: {}, headers: ifMatchHeaders(etag!) }));
    expect(error.kind).toBe("stale");
    expect(error.message).toContain("Rechargez");
  });

  it("convertit une erreur de champ", async () => {
    server.use(http.post("*/api/v1/enrollments/:id/payments", () => problem(400, { errors: [{ field: "method", message: "Choisissez un moyen de paiement" }] })));
    const error = await failure(payment(idempotencyHeaders(createIdempotencyIntent())));
    expect(error.fieldErrors.method).toBe("Choisissez un moyen de paiement");
  });

  it("convertit un conflit de planning avec ses alternatives", async () => {
    const alternatives = [{ startsAt: "2027-01-15T10:00:00Z", endsAt: "2027-01-15T11:00:00Z" }];
    server.use(http.get("*/api/v1/sites/:siteId", () => problem(409, { code: "SCHEDULE_CONFLICT", alternatives })));
    const error = await failure(getSite({ path: { siteId: ID } }));
    expect(error.alternatives).toEqual(alternatives);
    expect(error.message).toBe("Ce créneau est en conflit avec le planning.");
  });

  it("signale une panne réseau", async () => {
    server.use(http.get("*/api/v1/sites/:siteId", () => HttpResponse.error()));
    expect((await failure(getSite({ path: { siteId: ID } }))).kind).toBe("network");
  });

  it("laisse une annulation telle quelle", async () => {
    server.use(http.get("*/api/v1/sites/:siteId", () => HttpResponse.json({})));
    const controller = new AbortController();
    controller.abort();
    const error = await getSite({ path: { siteId: ID }, signal: controller.signal }).catch((reason: unknown) => reason);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as Error).name).toBe("AbortError");
  });

  it("envoie page, size et sort au serveur", async () => {
    let search = "";
    server.use(
      http.get("*/api/v1/sites/:siteId/enrollments", ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json({ items: [], page: 2, size: 10, totalItems: 0 });
      })
    );
    await listSiteEnrollments({ path: { siteId: ID }, query: pageQuery({ page: 2, size: 10, sort: { field: "createdAt", direction: "desc" } }) });
    expect(search).toBe("?page=2&size=10&sort=-createdAt");
  });
});
