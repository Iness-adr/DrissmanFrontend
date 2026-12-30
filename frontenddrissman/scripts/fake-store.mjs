// Source commune des faux backends (développement et tests seulement) : des « mondes » en mémoire.
// Un jeton désigne une personne et un monde ; il ne possède aucune donnée.
//  - mode démonstration (défaut) : toutes les connexions partagent le monde « demo » ;
//  - FAKE_DEMO_MODE=isolated (Playwright) : chaque connexion reçoit son propre monde, sauf si le test en nomme un.
import { randomUUID } from "node:crypto";

export const DEMO_WORLD = "demo";

/** `seed` construit l'état de départ d'un monde. */
export function createStore({ seed, isolated }) {
  const worlds = new Map();
  const sessions = new Map(); // jeton -> { persona, world }

  function worldNamed(name) {
    if (!worlds.has(name)) worlds.set(name, seed());
    return worlds.get(name);
  }

  return {
    isolated,
    /** Monde lu par la vitrine, qui n'a pas de jeton. */
    publicWorld: () => worldNamed(DEMO_WORLD),
    open(token, persona, world) {
      sessions.set(token, { persona, world: isolated ? world || randomUUID() : DEMO_WORLD });
    },
    /** `undefined` si le jeton est inconnu. */
    session(token) {
      const found = sessions.get(token);
      return found && { token, persona: found.persona, world: worldNamed(found.world) };
    },
    /** Rétablit les données de départ ; les connexions ouvertes restent valables. */
    reset() {
      worlds.delete(DEMO_WORLD);
    }
  };
}
