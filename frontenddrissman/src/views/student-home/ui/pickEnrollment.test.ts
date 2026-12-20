import { describe, expect, it } from "vitest";
import type { Enrollment } from "@/shared/api";
import { pickEnrollment } from "./StudentHomePage";

const enrollment = (id: string, status: Enrollment["status"]) => ({ id, status }) as Enrollment;

describe("pickEnrollment", () => {
  it("préfère l'inscription active, sinon la plus récente (première de la liste)", () => {
    expect(pickEnrollment([enrollment("a", "SUBMITTED"), enrollment("b", "ACTIVE")])?.id).toBe("b");
    expect(pickEnrollment([enrollment("a", "DRAFT"), enrollment("b", "TERMINATED")])?.id).toBe("a");
    expect(pickEnrollment([])).toBeUndefined();
  });
});
