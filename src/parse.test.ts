import { describe, expect, it } from "vitest";
import { countWords, extractUrls, parseRewrite, parseSource } from "./parse.js";

describe("parseSource", () => {
  it("strips markers and records marked facts and caveats", () => {
    const parsed = parseSource(
      "Ship on [[3 March]]. [[!Do not restart the queue during the run.]]",
    );
    expect(parsed.plain).toBe(
      "Ship on 3 March. Do not restart the queue during the run.",
    );
    expect(parsed.facts).toEqual([
      { text: "3 March", caveat: false, origin: "marker" },
      {
        text: "Do not restart the queue during the run.",
        caveat: true,
        origin: "marker",
      },
    ]);
  });

  it("protects every URL without a marker and drops duplicates", () => {
    const parsed = parseSource(
      "See https://example.com/a, then https://example.com/a again.",
    );
    expect(parsed.facts).toEqual([
      { text: "https://example.com/a", caveat: false, origin: "url" },
    ]);
  });
});

describe("parseRewrite", () => {
  it("splits visible text from a details fold", () => {
    const parsed = parseRewrite(
      "Decision: go.\n\n<details>\n<summary>Detail</summary>\n\nWhy.\n\n</details>\n",
    );
    expect(parsed.visible.trim()).toBe("Decision: go.");
    expect(parsed.fold).toBe("Why.");
    expect(parsed.foldKind).toBe("details");
    expect(parsed.foldClosed).toBe(true);
  });

  it("flags an unclosed details fold", () => {
    expect(parseRewrite("Decision: go.\n<details>\nWhy.").foldClosed).toBe(
      false,
    );
  });

  it("splits visible text from a thread fold", () => {
    const parsed = parseRewrite("Decision: go.\n\nThread:\nWhy.\n");
    expect(parsed.foldKind).toBe("thread");
    expect(parsed.fold).toBe("Why.");
  });

  it("treats a message without a fold as all visible", () => {
    const parsed = parseRewrite("Decision: go.");
    expect(parsed.foldKind).toBe("none");
    expect(parsed.visible).toBe("Decision: go.");
  });
});

describe("helpers", () => {
  it("counts words that hold a letter or digit", () => {
    expect(countWords("Decision: ship v2 - today.")).toBe(4);
  });

  it("trims trailing punctuation from URLs", () => {
    expect(extractUrls("Read https://example.com/x?y=1.")).toEqual([
      "https://example.com/x?y=1",
    ]);
  });
});
