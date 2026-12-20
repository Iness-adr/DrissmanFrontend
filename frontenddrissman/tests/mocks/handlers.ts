import { http, HttpResponse } from "msw";

// API simulée. Les handlers conformes au contrat (docs/api) viendront avec les premières fonctionnalités.
export const handlers = [http.get("http://mock.local/ping", () => HttpResponse.json({ status: "ok" }))];
