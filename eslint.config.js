import { createConfig } from '@cteic/eslint-config';

export default [
  ...createConfig({
    tsconfigRootDir: import.meta.dirname,
    oversized: ['src/checks.ts', 'src/run-cli.ts'],
  }),
  {
    rules: {
      'func-style': ['error', 'declaration'],
    },
  },
];
