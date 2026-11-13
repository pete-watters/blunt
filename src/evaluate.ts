import { CHECK_IDS, CHECKS } from "./checks.js";
import type { CheckResult } from "./checks.js";
import { countWords, parseRewrite, parseSource } from "./parse.js";
import { MODE_RULES } from "./rules.js";
import type { Mode, ModeRule } from "./rules.js";

export interface EvaluateOptions {
  mode?: Mode;
  maxRatio?: number;
  maxVisibleWords?: number;
}

export interface Metrics {
  sourceWords: number;
  visibleWords: number;
  foldWords: number;
  ratio: number;
  protectedFacts: number;
  caveats: number;
}

export interface Report {
  pass: boolean;
  mode: Mode;
  metrics: Metrics;
  checks: CheckResult[];
}

export function evaluate(
  sourceText: string,
  rewriteText: string,
  options: EvaluateOptions = {},
): Report {
  const mode = options.mode ?? "rewrite";
  const rule: ModeRule = {
    ...MODE_RULES[mode],
    ...(options.maxRatio === undefined ? {} : { maxRatio: options.maxRatio }),
    ...(options.maxVisibleWords === undefined
      ? {}
      : { maxVisibleWords: options.maxVisibleWords }),
  };

  const source = parseSource(sourceText);
  const sourceWords = countWords(source.plain);
  if (sourceWords === 0) {
    throw new Error("source text is empty");
  }

  const rewrite = parseRewrite(rewriteText);
  const visibleWords = countWords(rewrite.visible);
  const checks = CHECK_IDS.map((id) => CHECKS[id]({ source, rewrite, rule }));

  return {
    pass: checks.every((check) => check.pass),
    mode,
    metrics: {
      sourceWords,
      visibleWords,
      foldWords: countWords(rewrite.fold),
      ratio: Math.round((visibleWords / sourceWords) * 1000) / 1000,
      protectedFacts: source.facts.length,
      caveats: source.facts.filter((fact) => fact.caveat).length,
    },
    checks,
  };
}
