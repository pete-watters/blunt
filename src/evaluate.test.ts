import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluate.js";
import { CHECK_IDS } from "./checks.js";

const SOURCE =
  "We talked for a while and agreed to ship on [[2 June]] after review.";

describe("evaluate", () => {
  it("runs every check in a fixed order and reports metrics", () => {
    const report = evaluate(SOURCE, "Decision: ship 2 June.\nAsk: review.");
    expect(report.checks.map((check) => check.id)).toEqual([...CHECK_IDS]);
    expect(report.pass).toBe(true);
    expect(report.metrics).toEqual({
      sourceWords: 14,
      visibleWords: 6,
      foldWords: 0,
      ratio: 0.429,
      protectedFacts: 1,
      caveats: 0,
    });
  });

  it("fails overall when any check fails", () => {
    const report = evaluate(SOURCE, "Decision: ship soon.\nAsk: review.");
    expect(report.pass).toBe(false);
    expect(
      report.checks.filter((check) => !check.pass).map((check) => check.id),
    ).toEqual(["protected-facts"]);
  });

  it("applies option overrides to the mode rule", () => {
    const rewrite = "Decision: ship 2 June.\nAsk: review.";
    expect(evaluate(SOURCE, rewrite, { maxRatio: 0.2 }).pass).toBe(false);
    expect(
      evaluate(SOURCE, rewrite, { mode: "draft", maxVisibleWords: 4 }).pass,
    ).toBe(false);
  });

  it("rejects an empty source", () => {
    expect(() => evaluate("  ", "Decision: go.")).toThrow(
      "source text is empty",
    );
  });
});
