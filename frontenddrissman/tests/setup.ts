import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "./mocks/server";

// next/font ne fonctionne que dans le compilateur de Next : en test, on renvoie des noms de variables fixes.
vi.mock("next/font/local", () => ({
  default: (options: { variable?: string }) => ({ className: "font-mock", variable: options.variable ?? "font-mock-variable" })
}));

// Toute requête non déclarée dans tests/mocks/handlers.ts fait échouer le test.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
