import { describe, expect, it } from "vitest";
import { fmtBytes, fmtMinutes, plural } from "./format";

describe("format helpers", () => {
  it("formats durations", () => { expect(fmtMinutes(45)).toBe("45 min"); expect(fmtMinutes(120)).toBe("2 h"); expect(fmtMinutes(150)).toBe("2 h 30 min"); });
  it("formats sizes and plurals", () => { expect(fmtBytes(2048)).toBe("2.0 KB"); expect(plural(1, "lesson")).toBe("1 lesson"); expect(plural(3, "lesson")).toBe("3 lessons"); });
});
