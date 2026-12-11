export const MODES = ['rewrite', 'draft', 'status'] as const;

export type Mode = (typeof MODES)[number];

export interface ModeRule {
  lead: 'Decision' | 'Status';
  foldRequiredAboveWords: number | null;
  maxRatio: number | null;
  maxVisibleWords: number | null;
}

export const MODE_RULES: Readonly<Record<Mode, ModeRule>> = {
  rewrite: {
    lead: 'Decision',
    foldRequiredAboveWords: 80,
    maxRatio: 0.5,
    maxVisibleWords: null,
  },
  draft: {
    lead: 'Decision',
    foldRequiredAboveWords: null,
    maxRatio: null,
    maxVisibleWords: 120,
  },
  status: {
    lead: 'Status',
    foldRequiredAboveWords: null,
    maxRatio: null,
    maxVisibleWords: 50,
  },
};

export function isMode(value: string): value is Mode {
  return MODES.some((mode) => mode === value);
}
