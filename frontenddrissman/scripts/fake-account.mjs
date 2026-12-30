// Faux backend du compte (développement et tests seulement) : profil, photo, notifications.
import { randomUUID } from "node:crypto";

export function createAccountBackend(port) {
  const photos = new Map();

  /** Profil et préférences d'une personne dans un monde. */
  function stateOf({ world: { accounts }, persona: { user } }) {
    if (!accounts.has(user.id)) {
      accounts.set(user.id, {
        profile: { userId: user.id, firstName: user.firstName, lastName: user.lastName, email: `${user.firstName}.${user.lastName}@example.org`.normalize("NFD").replace(/[^\w.@]/g, "").toLowerCase(), phone: "237 600000000" },
        preferences: { email: true, sms: false, push: false }
      });
    }
    return accounts.get(user.id);
  }

  /** Photo servie sans jeton, à une adresse aléatoire. */
  function photo(url, send, response) {
    const found = photos.get(url.pathname.split("/")[2]);
    if (!found) return send(response, 404, "Introuvable", "text/plain");
    response.writeHead(200, { "Content-Type": "image/png" });
    response.end(found);
  }

  async function handle(request, url, session, send, response) {
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = request.method;
    if (!["/me/profile", "/me/profile/photo", "/me/notifications", "/me/notifications/read-all", "/me/notification-preferences"].includes(path)) return false;
    const state = stateOf(session);
    const notifications = session.world.notifications.get(session.persona.user.id) ?? [];
    const raw = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return Buffer.concat(chunks);
    };

    if (path === "/me/notifications/read-all") {
      for (const item of notifications) item.readAt ??= new Date().toISOString();
      response.writeHead(204).end();
      return true;
    }
    if (path === "/me/notifications") {
      const items = notifications.filter(item => url.searchParams.get("unreadOnly") !== "true" || !item.readAt).reverse().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
