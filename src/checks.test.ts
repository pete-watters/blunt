import { describe, expect, it } from "vitest";
import {
  checkCaveatsVisible,
  checkLength,
  checkNoEmDash,
  checkProtectedFacts,
  checkSingleRequest,
  checkStructure,
} from "./checks.js";
import type { CheckInput } from "./checks.js";
import { parseRewrite, parseSource } from "./parse.js";
import { MODE_RULES } from "./rules.js";
import type { ModeRule } from "./rules.js";

const LONG_SOURCE = `${"word ".repeat(100)}Ship on [[4 May]]. [[!Back up the cache first.]] https://example.com/t/9`;

function input(
  rewrite: string,
  source = LONG_SOURCE,
  rule: ModeRule = MODE_RULES.rewrite,
): CheckInput {
  return { source: parseSource(source), rewrite: parseRewrite(rewrite), rule };
}

const GOOD = [
  "Decision: ship on 4 May.",
  "",
  "Ask: Sam, approve https://example.com/t/9 by Friday.",
  "",
  "Caveat: Back up the cache first.",
  "",
  "<details>",
  "<summary>Detail</summary>",
  "",
  "The rest of the history.",
  "",
  "</details>",
].join("\n");

describe("structure", () => {
  it("passes a rewrite that leads with Decision and folds detail", () => {
    expect(checkStructure(input(GOOD)).pass).toBe(true);
  });

  it("accepts a bold lead label", () => {
    expect(
      checkStructure(input(GOOD.replace("Decision:", "**Decision:**"))).pass,
    ).toBe(true);
  });

  it("fails when the decision is not first", () => {
    const result = checkStructure(input(`Hi all,\n\n${GOOD}`));
    expect(result.pass).toBe(false);
    expect(result.detail).toContain('"Decision:"');
  });

  it("fails a long source rewritten without a fold", () => {
    const result = checkStructure(input("Decision: ship.\n\nAsk: approve."));
    expect(result.pass).toBe(false);
    expect(result.detail).toContain("must be folded");
  });

  it("fails an unclosed or empty fold", () => {
    expect(checkStructure(input("Decision: ship.\n<details>\nWhy.")).pass).toBe(
      false,
    );
    expect(checkStructure(input("Decision: ship.\nThread:\n")).pass).toBe(
      false,
    );
  });

  it("fails when markers leak into the output", () => {
    expect(checkStructure(input(GOOD.replace("4 May", "[[4 May]]"))).pass).toBe(
      false,
    );
  });

  it("uses Status as the lead in status mode", () => {
    const status = input(
      "Status: in review.\nAsk: none.",
      "a b",
      MODE_RULES.status,
    );
    expect(checkStructure(status).pass).toBe(true);
    const wrong = input("Decision: in review.", "a b", MODE_RULES.status);
    expect(checkStructure(wrong).pass).toBe(false);
  });
});

describe("length", () => {
  it("passes when visible text is under the ratio", () => {
    expect(checkLength(input(GOOD)).pass).toBe(true);
  });

  it("does not count folded words", () => {
    const folded = `${GOOD.replace("</details>", "")}${"more ".repeat(200)}\n</details>`;
    expect(checkLength(input(folded)).pass).toBe(true);
  });

  it("fails when visible text is over the ratio", () => {
    const result = checkLength(input(`Decision: ${"word ".repeat(80)}`));
    expect(result.pass).toBe(false);
    expect(result.detail).toContain("limit is 0.5");
  });

  it("fails status text over the word cap", () => {
    const result = checkLength(
      input(`Status: ${"word ".repeat(60)}`, "a", MODE_RULES.status),
    );
    expect(result.pass).toBe(false);
    expect(result.detail).toContain("limit is 50");
  });
});

describe("single-request", () => {
  it("passes one Ask line with one question and a URL query", () => {
    expect(
      checkSingleRequest(
        input("Decision: go.\nAsk: can you merge https://example.com/p?id=2?"),
      ).pass,
    ).toBe(true);
  });

  it("fails with no Ask line or two Ask lines", () => {
    expect(checkSingleRequest(input("Decision: go.")).pass).toBe(false);
    expect(
      checkSingleRequest(input("Decision: go.\nAsk: merge.\nAsk: deploy."))
        .pass,
    ).toBe(false);
  });

  it("fails an empty Ask line or one that holds two questions", () => {
    expect(checkSingleRequest(input("Decision: go.\nAsk:")).pass).toBe(false);
    expect(
      checkSingleRequest(input("Decision: go.\nAsk: merge? deploy?")).pass,
    ).toBe(false);
  });

  it("fails a request hidden in the visible text", () => {
    const result = checkSingleRequest(
      input("Decision: go.\nAsk: merge.\n- Could you also tag it."),
    );
    expect(result.pass).toBe(false);
    expect(result.detail).toContain("Could you also tag it.");
  });

  it("ignores questions inside the fold", () => {
    expect(
      checkSingleRequest(
        input("Decision: go.\nAsk: merge.\nThread:\nWho owns the cache?"),
      ).pass,
    ).toBe(true);
  });
});

describe("protected-facts", () => {
  it("passes when every fact appears, in visible text or fold", () => {
    expect(checkProtectedFacts(input(GOOD)).pass).toBe(true);
  });

  it("matches across case and whitespace changes", () => {
    expect(
      checkProtectedFacts(
        input(GOOD.replace("Back up the cache", "back  up\nthe cache")),
      ).pass,
    ).toBe(true);
  });

  it("fails and names each missing fact", () => {
    const result = checkProtectedFacts(
      input(
        GOOD.replace("4 May", "early May").replace(
          "https://example.com/t/9",
          "the ticket",
        ),
      ),
    );
    expect(result.pass).toBe(false);
    expect(result.problems).toEqual([
      "missing protected fact: 4 May",
      "missing protected fact: https://example.com/t/9",
    ]);
  });
});

describe("caveats-visible", () => {
  it("passes when the caveat is above the fold", () => {
    expect(checkCaveatsVisible(input(GOOD)).pass).toBe(true);
  });

  it("fails when the caveat is only in the fold", () => {
    const folded = GOOD.replace("Caveat: Back up the cache first.", "").replace(
      "The rest of the history.",
      "Back up the cache first.",
    );
    expect(checkProtectedFacts(input(folded)).pass).toBe(true);
    expect(checkCaveatsVisible(input(folded)).pass).toBe(false);
  });

  it("fails when the caveat is cut", () => {
    expect(
      checkCaveatsVisible(
        input(GOOD.replace("Caveat: Back up the cache first.", "")),
      ).pass,
    ).toBe(false);
  });
});

describe("no-em-dash", () => {
  it("passes text with hyphens and en dashes", () => {
    expect(checkNoEmDash(input("Decision: 2026-2027 – go.")).pass).toBe(true);
  });

  it("fails and reports the line of each em dash", () => {
    const result = checkNoEmDash(input("Decision: go.\nAsk: merge — today."));
    expect(result.pass).toBe(false);
    expect(result.problems).toEqual(["line 2 has 1 em dash character(s)"]);
  });
});
