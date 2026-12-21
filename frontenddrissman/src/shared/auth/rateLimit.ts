/**
 * Limite de débit en mémoire, par fenêtre fixe. Elle freine les envois automatiques sur une seule
 * instance ; la limite de référence reste à poser sur le serveur frontal et dans le backend.
 */
export function createRateLimiter(limit: number, windowMs: number, maxKeys = 10_000) {
  const windows = new Map<string, { start: number; count: number }>();
  return function allow(key: string, now: number = Date.now()): boolean {
    const current = windows.get(key);
    if (!current || now - current.start >= windowMs) {
      // La mémoire reste bornée même si les clés sont inventées.
      if (windows.size >= maxKeys) windows.clear();
      windows.set(key, { start: now, count: 1 });
      return true;
    }
    current.count += 1;
    return current.count <= limit;
  };
}
