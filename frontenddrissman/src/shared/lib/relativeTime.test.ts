import { describe, expect, it } from "vitest";
import { formatRelative } from "./relativeTime";

const now = Date.parse("2026-12-21T12:00:00Z");

describe("temps écoulé", () => {
  it.each([
    ["2026-12-21T11:59:30Z", "À l’instant"],
    ["2026-12-21T11:15:00Z", "Il y a 45 min"],
    ["2026-12-21T09:00:00Z", "Il y a 3 h"],
    ["2026-12-19T12:00:00Z", "Il y a 2 j"],
    ["2026-12-01T12:00:00Z", "01/12/2026"]
  ])("%s → %s", (iso, expected) => {
    expect(formatRelative(iso, now)).toBe(expected);
  });
});
