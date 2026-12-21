// Faux backend du compte (développement et tests seulement) : profil, photo, notifications.
import { randomUUID } from "node:crypto";

export function createAccountBackend(port) {
  const states = new Map();
  const photos = new Map();

  function stateOf(token) {
    if (!states.has(token)) {
      const notifications = Array.from({ length: 23 }, (_, index) => {
        const createdAt = new Date(Date.now() - index * 3_600_000).toISOString();
        return { id: randomUUID(), title: `Notification ${index + 1}`, body: "Message de démonstration.", createdAt, ...(index < 3 ? {} : { readAt: createdAt }) };
      });
      states.set(token, {
        profile: { userId: "00000000-0000-4000-8000-0000000000ff", firstName: "Awa", lastName: "Test", email: "awa.test@example.org", phone: "237 600000000" },
        preferences: { email: true, sms: false, push: false },
        notifications
      });
    }
    return states.get(token);
  }

  /** Photo servie sans jeton, à une adresse aléatoire. */
  function photo(url, send, response) {
    const found = photos.get(url.pathname.split("/")[2]);
    if (!found) return send(response, 404, "Introuvable", "text/plain");
    response.writeHead(200, { "Content-Type": "image/png" });
    response.end(found);
  }

  async function handle(request, url, token, send, response) {
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = request.method;
    if (!["/me/profile", "/me/profile/photo", "/me/notifications", "/me/notifications/read-all", "/me/notification-preferences"].includes(path)) return false;
    const state = stateOf(token);
    const raw = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return Buffer.concat(chunks);
    };

    if (path === "/me/notifications/read-all") {
      for (const item of state.notifications) item.readAt ??= new Date().toISOString();
      response.writeHead(204).end();
      return true;
    }
    if (path === "/me/notifications") {
      const items = state.notifications.filter(item => url.searchParams.get("unreadOnly") !== "true" || !item.readAt);
      const size = Number(url.searchParams.get("size") ?? 20);
      const page = Number(url.searchParams.get("page") ?? 0);
      return send(response, 200, { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length });
    }
    if (path === "/me/notification-preferences") {
      if (method === "PUT") state.preferences = JSON.parse((await raw()).toString());
      return send(response, 200, state.preferences);
    }
    if (path === "/me/profile/photo") {
      const body = await raw();
      // Extrait le fichier du corps multipart (un seul champ).
      const start = body.indexOf("\r\n\r\n") + 4;
      const id = randomUUID();
      photos.set(id, body.subarray(start, body.lastIndexOf("\r\n--")));
      state.profile.photoUrl = `http://127.0.0.1:${port}/photo/${id}`;
      return send(response, 200, state.profile);
    }
    if (method === "PATCH") Object.assign(state.profile, JSON.parse((await raw()).toString()));
    return send(response, 200, state.profile);
  }

  return { handle, photo };
}
