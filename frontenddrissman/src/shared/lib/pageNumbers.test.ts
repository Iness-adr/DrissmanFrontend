import { describe, expect, it } from "vitest";
import { pageNumbers } from "./pageNumbers";

describe("pageNumbers", () => {
  it("abrège la pagination", () => {
    expect(pageNumbers(1, 5)).toEqual([1, 2, 3, null, 5]);
    expect(pageNumbers(5, 5)).toEqual([1, null, 3, 4, 5]);
    expect(pageNumbers(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
    expect(pageNumbers(1, 2)).toEqual([1, 2]);
  });
});
