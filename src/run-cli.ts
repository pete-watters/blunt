import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { evaluate } from './evaluate.js';
import type { EvaluateOptions } from './evaluate.js';
import { isMode, MODES } from './rules.js';

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export const USAGE = `Usage: blunt-eval --source <file> --rewrite <file> [--mode ${MODES.join('|')}] [--max-ratio <n>] [--max-words <n>]`;

function usageError(message: string): CliResult {
  return {
    exitCode: 2,
    stdout: '',
    stderr: `${JSON.stringify({ error: message, usage: USAGE }, null, 2)}\n`,
  };
}

interface LimitResult {
  value?: number;
  error?: string;
}

function parseLimit(name: string, raw: string | undefined): LimitResult {
  if (raw === undefined) {
    return {};
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    return { error: `--${name} must be a positive number` };
  }
  return { value };
}

export async function runCli(args: string[]): Promise<CliResult> {
  let values;
  try {
    ({ values } = parseArgs({
      args,
      strict: true,
      options: {
        source: { type: 'string' },
        rewrite: { type: 'string' },
        mode: { type: 'string', default: 'rewrite' },
        'max-ratio': { type: 'string' },
        'max-words': { type: 'string' },
      },
    }));
  } catch (error) {
    return usageError(error instanceof Error ? error.message : String(error));
  }

  if (values.source === undefined || values.rewrite === undefined) {
    return usageError('--source and --rewrite are required');
  }
  if (!isMode(values.mode)) {
    return usageError(`--mode must be one of ${MODES.join(', ')}`);
  }

  const options: EvaluateOptions = { mode: values.mode };
  const maxRatio = parseLimit('max-ratio', values['max-ratio']);
  const maxWords = parseLimit('max-words', values['max-words']);
  const limitError = maxRatio.error ?? maxWords.error;
  if (limitError !== undefined) {
    return usageError(limitError);
  }
  if (maxRatio.value !== undefined) {
    options.maxRatio = maxRatio.value;
  }
  if (maxWords.value !== undefined) {
    options.maxVisibleWords = maxWords.value;
  }

  try {
    const [sourceText, rewriteText] = await Promise.all([
      readFile(values.source, 'utf8'),
      readFile(values.rewrite, 'utf8'),
    ]);
    const report = evaluate(sourceText, rewriteText, options);
    return {
      exitCode: report.pass ? 0 : 1,
      stdout: `${JSON.stringify(report, null, 2)}\n`,
      stderr: '',
    };
  } catch (error) {
    return usageError(error instanceof Error ? error.message : String(error));
  }
}
