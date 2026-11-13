export { evaluate } from "./evaluate.js";
export type { EvaluateOptions, Metrics, Report } from "./evaluate.js";
export {
  CHECK_IDS,
  CHECKS,
  checkCaveatsVisible,
  checkLength,
  checkNoEmDash,
  checkProtectedFacts,
  checkSingleRequest,
  checkStructure,
} from "./checks.js";
export type { CheckId, CheckInput, CheckResult } from "./checks.js";
export { countWords, parseRewrite, parseSource } from "./parse.js";
export type {
  FoldKind,
  ParsedRewrite,
  ParsedSource,
  ProtectedFact,
} from "./parse.js";
export { MODE_RULES, MODES, isMode } from "./rules.js";
export type { Mode, ModeRule } from "./rules.js";
