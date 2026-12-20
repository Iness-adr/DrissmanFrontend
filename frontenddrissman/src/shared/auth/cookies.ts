/** Attributs communs : invisibles au JavaScript, HTTPS (ou localhost) seulement. */
export const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;
