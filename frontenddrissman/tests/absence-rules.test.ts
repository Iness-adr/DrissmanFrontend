// @vitest-environment node
// Seuils de temps des absences : ils ne se vérifient qu'en choisissant l'heure, donc sans passer par HTTP.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

type World = { lessons: { id: string; startsAt: string; status: string }[] };
type Report = { type: string; reportedAt: string; justificationDeadline?: string; deductedMinutes: number; restoredMinutes: number };
type Rules = { recordAbsence: (world: World, lesson: World["lessons"][number], input: object) => Report; addJustification: (world: World, report: Report) => void };

const load = (file: string) => import(/* @vite-ignore */ pathToFileURL(join(process.cwd(), "scripts", file)).href) as Promise<unknown>;
const HOUR = 3_600_000;
let rules: Rules;
let seedWorld: () => World;
beforeAll(async () => {
  rules = (await load("fake-absences.mjs")) as Rules;
  seedWorld = ((await load("fake-seed.mjs")) as { seedWorld: () => World }).seedWorld;
});

/** Absence signalée `notice` millisecondes avant la séance. */
function reportedBefore(notice: number) {
  const world = seedWorld();
  const lesson = world.lessons.find(item => item.status === "PLANNED")!;
  return { world, report: rules.recordAbsence(world, lesson, { by: {}, reason: "Voyage", at: Date.parse(lesson.startsAt) - notice }) };
}

describe("absence d'un élève", () => {
  it.each([
    ["exactement 24 h avant", 24 * HOUR, "REPORTED_IN_TIME", true],
    ["une milliseconde de moins", 24 * HOUR - 1, "LATE_CANCELLATION", false]
  ])("%s", (_, notice, type, restored) => {
    const { world, report } = reportedBefore(notice);
    expect(report.type).toBe(type);
    expect(report.deductedMinutes).toBeGreaterThan(0);
    rules.addJustification(world, report);
    expect(report.restoredMinutes).toBe(restored ? report.deductedMinutes : 0);
  });

  it("le justificatif se dépose dans les 48 h qui suivent le signalement", () => {
    const { report } = reportedBefore(30 * HOUR);
    expect(Date.parse(report.justificationDeadline!) - Date.parse(report.reportedAt)).toBe(48 * HOUR);
  });
});
