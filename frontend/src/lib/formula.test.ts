import { describe, expect, it } from "vitest";
import { expandRange, explainError, formatValue, parseInput, parseRef, refName, Sheet, XlError } from "./formula";

const DATA = { A1: 10, A2: 20, A3: 30, B1: "text", B2: null };
const ev = (f: string, cells: Record<string, string | number | null> = DATA) => new Sheet({ ...cells, Z60: f }).value("Z60");

describe("formula engine (mirrors the backend engine)", () => {
  it.each([
    ["=SUM(A1:A3)", 60], ["=AVERAGE(A1:A3)", 20], ["=MIN(A1:A3)", 10], ["=MAX(A1:A3)", 30], ["=COUNT(A1:B3)", 3], ["=COUNTA(A1:B3)", 4],
    ["=COUNTBLANK(A1:B3)", 2], ['=IF(A1>5,"big","small")', "big"], ["=IF(A1>50,1,2)", 2], ["=SUM(A1,A2,5)", 35], ["=A1+A2*2", 50], ["=(A1+A2)*2", 60],
    ["=2^3", 8], ["=-A1", -10], ["=50%", 0.5], ['="a"&"b"', "ab"], ["=ROUND(2.345,2)", 2.35], ["=ROUND(-2.5,0)", -3], ['=COUNTIF(A1:A3,">15")', 2],
    ['=COUNTIF(B1:B2,"text")', 1], ['=IF(A1=10,"yes","no")', "yes"], ["=sum(a1:a3)", 60], ["=A1<>A2", true],
  ])("%s -> %s", (formula, expected) => expect(ev(formula as string)).toBe(expected));

  it.each([["=1/0", "#DIV/0!"], ["=AVERAGE(B2:B2)", "#DIV/0!"], ["=FOO(1)", "#NAME?"], ["=A1+B1", "#VALUE!"], ["=SUM(", "#VALUE!"], ["=ZZ99", "#REF!"], ["=1+", "#VALUE!"]])(
    "%s shows %s instead of throwing", (formula, code) => expect((ev(formula) as XlError).code).toBe(code));

  it("IF ignores the branch that is not chosen", () => expect(ev('=IF(A1>5,"ok",1/0)')).toBe("ok"));
  it("detects circular references", () => expect((new Sheet({ A1: "=B1", B1: "=A1" }).value("A1") as XlError).code).toBe("#CIRC!"));
  it("propagates errors to dependants", () => expect((new Sheet({ A1: "=1/0", A2: "=A1+1" }).value("A2") as XlError).code).toBe("#DIV/0!"));
  it("never executes code", () => {
    for (const evil of ["=__import__('os')", "=constructor.constructor('1')()", "=alert(1)", "=A1.toString()"]) expect(String(ev(evil))).toMatch(/^#/);
  });
  it("rejects over-long formulas and cells outside the grid", () => {
    expect(String(ev("=" + "1+".repeat(400) + "1"))).toBe("#VALUE!");
    expect(new Sheet({ A99: 1 }).raw).toEqual({});
  });
});

describe("helpers", () => {
  it("converts references", () => { expect(parseRef("$B$12")).toEqual([2, 12]); expect(refName(27, 3)).toBe("AA3"); expect(parseRef("12B")).toBeNull(); });
  it("expands ranges", () => expect(expandRange("A1:B2")).toEqual(["A1", "B1", "A2", "B2"]));
  it("parses typed input", () => { expect(parseInput("1,250")).toBe(1250); expect(parseInput("5 days")).toBe("5 days"); expect(parseInput("  ")).toBeNull(); expect(parseInput("=A1")).toBe("=A1"); });
  it("formats values and explains errors", () => {
    expect(formatValue(1234567)).toBe("1,234,567"); expect(formatValue(4.75)).toBe("4.75"); expect(formatValue(null)).toBe("");
    expect(explainError(ev("=1/0"))).toContain("divides by zero"); expect(explainError(5)).toBeNull();
  });
});
