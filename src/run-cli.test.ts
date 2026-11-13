import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runCli } from "./run-cli.js";

async function files(source: string, rewrite: string): Promise<string[]> {
  const dir = await mkdtemp(join(tmpdir(), "blunt-"));
  const sourcePath = join(dir, "source.md");
  const rewritePath = join(dir, "rewrite.md");
  await writeFile(sourcePath, source);
  await writeFile(rewritePath, rewrite);
  return ["--source", sourcePath, "--rewrite", rewritePath];
}

const SOURCE =
  "A long note that settles on shipping on [[9 July]] after a review.";

describe("runCli", () => {
  it("exits 0 and prints a JSON report on pass", async () => {
    const result = await runCli(
      await files(SOURCE, "Decision: ship 9 July.\nAsk: review."),
    );
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      pass: true,
      mode: "rewrite",
    });
  });

  it("exits 1 and prints a JSON report on failure", async () => {
    const result = await runCli(
      await files(SOURCE, "Decision: ship — soon.\nAsk: review."),
    );
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ pass: false });
  });

  it("passes mode and limits through", async () => {
    const args = await files(SOURCE, "Status: in review.\nAsk: none, 9 July.");
    expect((await runCli([...args, "--mode", "status"])).exitCode).toBe(0);
    expect(
      (await runCli([...args, "--mode", "status", "--max-words", "3"]))
        .exitCode,
    ).toBe(1);
  });

  it("exits 2 on usage errors", async () => {
    expect((await runCli([])).exitCode).toBe(2);
    const args = await files(SOURCE, "Decision: go.");
    expect((await runCli([...args, "--mode", "loud"])).exitCode).toBe(2);
    expect((await runCli([...args, "--max-ratio", "-1"])).exitCode).toBe(2);
    expect((await runCli([...args, "--unknown"])).exitCode).toBe(2);
    const missing = await runCli([
      "--source",
      "/no/such/file",
      "--rewrite",
      "/no/such/file",
    ]);
    expect(missing.exitCode).toBe(2);
    expect(missing.stderr).toContain("error");
  });
});
