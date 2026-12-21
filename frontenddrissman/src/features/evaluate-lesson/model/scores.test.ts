import { describe, expect, it } from "vitest";
import { parseScores } from "./scores";

describe("notes d'une séance", () => {
  it("accepte la virgule et les bornes du barème", () => {
    expect(parseScores({ vehicleKnowledge: "4,5", traffic: "8", parking: "0" })).toEqual({ vehicleKnowledge: 4.5, traffic: 8, parking: 0 });
  });
  it("refuse une note absente ou hors barème", () => {
    expect(parseScores({ vehicleKnowledge: "6", traffic: "4", parking: "4" })).toBeNull();
    expect(parseScores({ vehicleKnowledge: "", traffic: "4", parking: "4" })).toBeNull();
    expect(parseScores({ vehicleKnowledge: "3", traffic: "-1", parking: "4" })).toBeNull();
  });
});
