import { countWords, extractUrls, normalise } from "./parse.js";
import type { ParsedRewrite, ParsedSource } from "./parse.js";
import type { ModeRule } from "./rules.js";

export const CHECK_IDS = [
  "structure",
  "length",
  "single-request",
  "protected-facts",
  "caveats-visible",
  "no-em-dash",
] as const;

export type CheckId = (typeof CHECK_IDS)[number];

export interface CheckResult {
  id: CheckId;
  pass: boolean;
  detail: string;
  problems: string[];
}

export interface CheckInput {
  source: ParsedSource;
  rewrite: ParsedRewrite;
  rule: ModeRule;
}

const EM_DASH = String.fromCodePoint(0x2014);
const ASK_LINE = /^\s*(?:\*\*)?Ask:(?:\*\*)?\s*(.*)$/;
const REQUEST_PHRASE =
  /\b(?:please|can you|could you|would you|can someone|let me know|need you to)\b/i;

function result(
  id: CheckId,
  problems: string[],
  okDetail: string,
): CheckResult {
  return {
    id,
    pass: problems.length === 0,
    detail: problems.length === 0 ? okDetail : problems.join("; "),
    problems,
  };
}

function nonEmptyLines(text: string): string[] {
  return text.split(/\r?\n/).filter((line) => line.trim().length > 0);
}

export function checkStructure({
  source,
  rewrite,
  rule,
}: CheckInput): CheckResult {
  const problems: string[] = [];
  const firstLine = nonEmptyLines(rewrite.visible)[0] ?? "";
  const lead = new RegExp(`^(?:\\*\\*)?${rule.lead}:(?:\\*\\*)?\\s+\\S`);

  if (!lead.test(firstLine)) {
    problems.push(`first line must start with "${rule.lead}:" and a statement`);
  }

  const threshold = rule.foldRequiredAboveWords;
  if (
    threshold !== null &&
    countWords(source.plain) > threshold &&
    rewrite.foldKind === "none"
  ) {
    problems.push(
      `source is over ${String(threshold)} words, so detail must be folded into <details> or a Thread: section`,
    );
  }

  if (rewrite.foldKind === "details" && !rewrite.foldClosed) {
    problems.push("<details> block is not closed");
  }

  if (rewrite.foldKind !== "none" && countWords(rewrite.fold) === 0) {
    problems.push("fold is present but empty");
  }

  if (rewrite.raw.includes("[[")) {
    problems.push(
      "protected-fact markers [[ ]] must be removed from the output",
    );
  }

  return result("structure", problems, `leads with "${rule.lead}:"`);
}

export function checkLength({
  source,
  rewrite,
  rule,
}: CheckInput): CheckResult {
  const problems: string[] = [];
  const sourceWords = countWords(source.plain);
  const visibleWords = countWords(rewrite.visible);
  const ratio = visibleWords / sourceWords;
  const parts: string[] = [`${String(visibleWords)} visible words`];

  if (rule.maxRatio !== null) {
    parts.push(
      `ratio ${ratio.toFixed(3)} of ${String(sourceWords)} source words, limit ${String(rule.maxRatio)}`,
    );
    if (ratio > rule.maxRatio) {
      problems.push(
        `visible text is ${ratio.toFixed(3)} of the source, limit is ${String(rule.maxRatio)}`,
      );
    }
  }

  if (rule.maxVisibleWords !== null) {
    parts.push(`limit ${String(rule.maxVisibleWords)} words`);
    if (visibleWords > rule.maxVisibleWords) {
      problems.push(
        `visible text is ${String(visibleWords)} words, limit is ${String(rule.maxVisibleWords)}`,
      );
    }
  }

  return result("length", problems, parts.join(", "));
}

function stripUrls(line: string): string {
  let stripped = line;
  for (const url of extractUrls(line)) {
    stripped = stripped.split(url).join("");
  }
  return stripped;
}

export function checkSingleRequest({ rewrite }: CheckInput): CheckResult {
  const problems: string[] = [];
  const lines = nonEmptyLines(rewrite.visible);
  const askLines = lines.filter((line) => ASK_LINE.test(line));

  if (askLines.length !== 1) {
    problems.push(
      `expected exactly one "Ask:" line, found ${String(askLines.length)}`,
    );
  }

  for (const askLine of askLines) {
    const body = ASK_LINE.exec(askLine)?.[1]?.trim() ?? "";
    if (body.length === 0) {
      problems.push('"Ask:" line is empty');
    }
    const questions = stripUrls(body).split("?").length - 1;
    if (questions > 1) {
      problems.push(`"Ask:" line holds ${String(questions)} questions`);
    }
  }

  for (const line of lines) {
    if (ASK_LINE.test(line)) {
      continue;
    }
    const text = stripUrls(line);
    if (text.includes("?") || REQUEST_PHRASE.test(text)) {
      problems.push(`request outside the "Ask:" line: ${line.trim()}`);
    }
  }

  return result("single-request", problems, "one request, on the Ask: line");
}

export function checkProtectedFacts({
  source,
  rewrite,
}: CheckInput): CheckResult {
  const haystack = normalise(rewrite.raw);
  const missing = source.facts
    .filter((fact) => !haystack.includes(normalise(fact.text)))
    .map((fact) => `missing protected fact: ${fact.text}`);

  return result(
    "protected-facts",
    missing,
    `${String(source.facts.length)} of ${String(source.facts.length)} protected facts present`,
  );
}

export function checkCaveatsVisible({
  source,
  rewrite,
}: CheckInput): CheckResult {
  const visible = normalise(rewrite.visible);
  const caveats = source.facts.filter((fact) => fact.caveat);
  const hidden = caveats
    .filter((fact) => !visible.includes(normalise(fact.text)))
    .map((fact) => `caveat not in visible text: ${fact.text}`);

  return result(
    "caveats-visible",
    hidden,
    `${String(caveats.length)} of ${String(caveats.length)} caveats in visible text`,
  );
}

export function checkNoEmDash({ rewrite }: CheckInput): CheckResult {
  const problems: string[] = [];
  rewrite.raw.split(/\r?\n/).forEach((line, index) => {
    const count = line.split(EM_DASH).length - 1;
    if (count > 0) {
      problems.push(
        `line ${String(index + 1)} has ${String(count)} em dash character(s)`,
      );
    }
  });
  return result("no-em-dash", problems, "no em dash characters");
}

export const CHECKS: Readonly<
  Record<CheckId, (input: CheckInput) => CheckResult>
> = {
  structure: checkStructure,
  length: checkLength,
  "single-request": checkSingleRequest,
  "protected-facts": checkProtectedFacts,
  "caveats-visible": checkCaveatsVisible,
  "no-em-dash": checkNoEmDash,
};
