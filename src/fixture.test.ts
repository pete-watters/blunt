import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { evaluate } from './evaluate.js';

const dir = new URL('../examples/library-upgrade/', import.meta.url);

describe('library-upgrade fixture', () => {
  it('passes every check', async () => {
    const [source, rewrite] = await Promise.all([
      readFile(new URL('source.md', dir), 'utf8'),
      readFile(new URL('rewrite.md', dir), 'utf8'),
    ]);
    const report = evaluate(source, rewrite);
    expect(report.checks.filter((check) => !check.pass)).toEqual([]);
    expect(report.pass).toBe(true);
  });
});
