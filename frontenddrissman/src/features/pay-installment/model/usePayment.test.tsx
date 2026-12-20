import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Payment } from "@/shared/api";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";
import { usePayment } from "./usePayment";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const ENROLLMENT = "00000000-0000-4000-8000-0000000000e1";
const INSTALLMENT = "00000000-0000-4000-8000-0000000000a1";
const created: Payment = { id: "00000000-0000-4000-8000-0000000000c1", enrollmentId: ENROLLMENT, installmentId: INSTALLMENT, amount: { amount: 100000, currency: "XAF" }, method: "ORANGE_MONEY", status: "PENDING", createdAt: "2026-12-20T10:00:00Z" };
const BODY = { method: "ORANGE_MONEY", phone: "237612345678" } as const;

function mount() {
  return renderHook(() => usePayment({ enrollmentId: ENROLLMENT, installmentId: INSTALLMENT }));
}

/** Enregistre les en-têtes Idempotency-Key de chaque POST /payments. */
function recordPosts(respond: (count: number) => Response) {
  const keys: (string | null)[] = [];
  server.use(
    http.post("*/api/v1/enrollments/:id/payments", ({ request }) => {
      keys.push(request.headers.get("Idempotency-Key"));
      return respond(keys.length);
    })
  );
  return keys;
}

beforeEach(() => {
  sessionStorage.clear();
  refresh.mockClear();
});

describe("usePayment", () => {
  it("n'envoie jamais une demande de paiement sans Idempotency-Key", async () => {
    const keys = recordPosts(() => HttpResponse.json(created, { status: 201 }));
    const { result } = mount();
    await act(() => result.current.submit(BODY));
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("double envoi simultané : une seule requête part", async () => {
    const keys = recordPosts(() => HttpResponse.json(created, { status: 201 }));
    const { result } = mount();
    await act(async () => {
      await Promise.all([result.current.submit(BODY), result.current.submit(BODY)]);
    });
    expect(keys).toHaveLength(1);
  });

  it("après un échec transitoire (502), le renvoi garde la MÊME clé", async () => {
    const keys = recordPosts(count => (count === 1 ? problem(502) : HttpResponse.json(created, { status: 201 })));
    const { result } = mount();
    await act(() => result.current.submit(BODY));
    expect(result.current.state.phase).toBe("error");
    await act(() => result.current.submit(BODY));
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(result.current.state.phase).toBe("pending");
  });

  it("après un refus définitif (409), l'essai suivant reçoit une NOUVELLE clé", async () => {
    const keys = recordPosts(count => (count === 1 ? problem(409, { code: "INSTALLMENT_ALREADY_PAID" }) : HttpResponse.json(created, { status: 201 })));
    const { result } = mount();
    await act(() => result.current.submit(BODY));
    expect(result.current.state).toMatchObject({ phase: "error" });
    await act(() => result.current.submit(BODY));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("la clé survit à un rechargement de la page (même intention)", async () => {
    const keys = recordPosts(() => problem(504));
    const first = mount();
    await act(() => first.result.current.submit(BODY));
    first.unmount();
    const second = mount();
    await act(() => second.result.current.submit(BODY));
    expect(keys[1]).toBe(keys[0]);
  });

  it("n'accorde rien tant que GET /payments/{id} n'a pas répondu SUCCEEDED, puis recharge les données du serveur", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      recordPosts(() => HttpResponse.json({ ...created, status: "SUCCEEDED" }, { status: 201 }));
      let reads = 0;
      server.use(http.get("*/api/v1/payments/:id", () => HttpResponse.json({ ...created, status: ++reads >= 2 ? "SUCCEEDED" : "PENDING" })));
      const { result } = mount();
      await act(() => result.current.submit(BODY));
      expect(result.current.state.phase).toBe("pending");
      expect(refresh).not.toHaveBeenCalled();
      await act(() => vi.advanceTimersByTimeAsync(2100));
      await waitFor(() => expect(reads).toBe(1));
      expect(result.current.state.phase).toBe("pending");
      await act(() => vi.advanceTimersByTimeAsync(3100));
      await waitFor(() => expect(result.current.state.phase).toBe("succeeded"));
      expect(refresh).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("reprend un paiement PENDING déjà créé sans renvoyer de demande", async () => {
    const keys = recordPosts(() => HttpResponse.json(created, { status: 201 }));
    server.use(http.get("*/api/v1/payments/:id", () => HttpResponse.json(created)));
    const { result } = renderHook(() => usePayment({ enrollmentId: ENROLLMENT, installmentId: INSTALLMENT, existingPayment: created }));
    expect(result.current.state.phase).toBe("pending");
    expect(keys).toHaveLength(0);
  });
});
