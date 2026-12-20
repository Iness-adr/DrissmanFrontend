import { beforeEach, describe, expect, it } from "vitest";
import { recallAbsence, rememberAbsence } from "./storage";

beforeEach(() => localStorage.clear());

describe("mémoire du signalement", () => {
  it("retrouve l'identifiant par séance", () => {
    rememberAbsence("l1", { id: "a1", justificationDeadline: "2026-12-22T10:00:00Z" });
    expect(recallAbsence("l1")).toEqual({ id: "a1", justificationDeadline: "2026-12-22T10:00:00Z" });
    expect(recallAbsence("l2")).toBeNull();
  });
  it("ignore une valeur corrompue", () => {
    localStorage.setItem("drissman:absence:l1", "{pas du json");
    expect(recallAbsence("l1")).toBeNull();
    localStorage.setItem("drissman:absence:l1", JSON.stringify({ id: 3 }));
    expect(recallAbsence("l1")).toBeNull();
  });
});
