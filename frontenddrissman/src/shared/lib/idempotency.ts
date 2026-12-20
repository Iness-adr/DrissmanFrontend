/**
 * Clé d'idempotence par intention de l'utilisateur (CLAUDE.md §4) : la même clé sert aux relances
 * (double clic, coupure réseau) ; `renew()` pour une nouvelle tentative volontaire ou si le contenu
 * de la demande change.
 */
export type IdempotencyIntent = {
  readonly key: string;
  renew: () => void;
};

/** UUID v4 ; `randomUUID` n'existe pas hors contexte sécurisé (http sur une adresse réseau). */
function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, (byte, index) => {
    const value = index === 6 ? (byte & 0x0f) | 0x40 : index === 8 ? (byte & 0x3f) | 0x80 : byte;
    return value.toString(16).padStart(2, "0");
  }).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Intention dont la clé survit au rechargement de la page (sessionStorage) : sert aux paiements. */
export type StoredIdempotencyIntent = IdempotencyIntent & { clear: () => void };

/** La clé n'est lue ou créée qu'au premier accès (jamais pendant le rendu serveur). */
export function createStoredIntent(storageKey: string): StoredIdempotencyIntent {
  const read = (): string | null => {
    try {
      return sessionStorage.getItem(storageKey);
    } catch {
      return null;
    }
  };
  const write = (value: string | null) => {
    try {
      if (value === null) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, value);
    } catch {
      // Stockage refusé : la clé reste valable pour la page ouverte.
    }
  };
  let memory: string | null = null;
  const current = () => {
    memory ??= read() ?? uuid();
    write(memory);
    return memory;
  };
  return {
    get key() {
      return current();
    },
    renew() {
      memory = uuid();
      write(memory);
    },
    clear() {
      memory = null;
      write(null);
    }
  };
}

export function createIdempotencyIntent(): IdempotencyIntent {
  let key = uuid();
  return {
    get key() {
      return key;
    },
    renew() {
      key = uuid();
    }
  };
}
