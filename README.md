# blunt

blunt rewrites long engineering messages so the reader sees the decision
first. It has two parts:

1. A portable agent skill, [`skills/blunt/SKILL.md`](./skills/blunt/SKILL.md).
2. `blunt-eval`, a deterministic evaluator that checks a rewrite against its
   source and exits non-zero when a rule fails.

## Why

PR comments, review replies, ticket updates and chat posts grow long. The
reader skims, misses the decision in the last paragraph, and answers the wrong
question. blunt puts the decision on line one, asks the reader for one thing,
keeps the numbers, dates, links and safety caveats, and folds the rest into a
`<details>` block or a thread reply.

## Use the skill

`SKILL.md` is a standard skill file with `name` and `description` frontmatter.

- **Agents that load skill files**: copy `skills/blunt` into the agent's skills
  directory, for example `~/.claude/skills/blunt` for Claude Code.
- **Any other model**: paste the body of `SKILL.md` into the system prompt.

The skill has three modes:

| Mode      | Give it                        | You get                                                  |
| --------- | ------------------------------ | -------------------------------------------------------- |
| `rewrite` | A long draft message           | `Decision:` and `Ask:` lines, facts, caveats, and a fold |
| `draft`   | A note of what you want to say | The same format, at most 120 visible words               |
| `status`  | A link to a PR or ticket       | A `Status:` line and an `Ask:` line, at most 50 words    |

To protect text in your input, wrap it in `[[double brackets]]`. Use
`[[!double brackets with a bang]]` for a safety caveat that must stay visible.
The skill keeps that text word for word and removes the brackets.

## Run the evaluator

```sh
pnpm install
pnpm eval:fixture
```

`pnpm eval:fixture` runs:

```sh
tsx src/cli.ts --source examples/library-upgrade/source.md --rewrite examples/library-upgrade/rewrite.md
```

After `pnpm build`, the same command runs as
`node dist/cli.js --source <file> --rewrite <file>`.

Options:

| Flag               | Meaning                                                        |
| ------------------ | -------------------------------------------------------------- |
| `--source <file>`  | The original message, with optional `[[ ]]` markers. Required. |
| `--rewrite <file>` | The rewritten message. Required.                               |
| `--mode <mode>`    | `rewrite` (default), `draft` or `status`.                      |
| `--max-ratio <n>`  | Override the visible-to-source word ratio limit.               |
| `--max-words <n>`  | Override the visible word limit.                               |

Exit codes: `0` all checks pass, `1` a check failed, `2` usage or file error.

Output on the example fixture:

```json
{
  "pass": true,
  "mode": "rewrite",
  "metrics": {
    "sourceWords": 268,
    "visibleWords": 73,
    "foldWords": 50,
    "ratio": 0.272,
    "protectedFacts": 7,
    "caveats": 1
  },
  "checks": [
    {
      "id": "structure",
      "pass": true,
      "detail": "leads with \"Decision:\"",
      "problems": []
    },
    {
      "id": "length",
      "pass": true,
      "detail": "73 visible words, ratio 0.272 of 268 source words, limit 0.5",
      "problems": []
    },
    {
      "id": "single-request",
      "pass": true,
      "detail": "one request, on the Ask: line",
      "problems": []
    },
    {
      "id": "protected-facts",
      "pass": true,
      "detail": "7 of 7 protected facts present",
      "problems": []
    },
    {
      "id": "caveats-visible",
      "pass": true,
      "detail": "1 of 1 caveats in visible text",
      "problems": []
    },
    {
      "id": "no-em-dash",
      "pass": true,
      "detail": "no em dash characters",
      "problems": []
    }
  ]
}
```

The library also exports `evaluate(source, rewrite, options)`, which returns
the same report object.

## Evaluation rules

| Check             | Passes when                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `structure`       | The first line starts with `Decision:` (`Status:` in status mode). A rewrite of a source over 80 words has a closed, non-empty fold. No `[[` markers remain. |
| `length`          | `rewrite`: visible words are at most 0.5 of source words. `draft`: at most 120 visible words. `status`: at most 50.                                          |
| `single-request`  | Exactly one non-empty `Ask:` line with at most one `?`. No other visible line has a `?` or a request phrase such as "could you". URLs are ignored.           |
| `protected-facts` | Every `[[marked]]` fact and every source URL appears in the rewrite. Matching ignores case and whitespace.                                                   |
| `caveats-visible` | Every `[[!caveat]]` appears above the fold.                                                                                                                  |
| `no-em-dash`      | The rewrite has no U+2014 character.                                                                                                                         |

Visible text is everything before the first `<details>` line or a line that
reads `Thread:`. A word is any whitespace-separated token with a letter or
digit.

## Development

Node and pnpm versions are pinned in `mise.toml`. Run `mise install` first.

| Command             | Does                 |
| ------------------- | -------------------- |
| `pnpm format`       | Format with Prettier |
| `pnpm format:check` | Check formatting     |
| `pnpm lint`         | ESLint               |
| `pnpm typecheck`    | TypeScript, no emit  |
| `pnpm test`         | Vitest               |
| `pnpm build`        | Compile to `dist`    |
| `pnpm eval:fixture` | Evaluate the example |

CI runs all of these on pull requests and on pushes to `dev` and `main`.

## Licence

Copyright 2026 Pete Watters. Licensed under the Apache License, Version 2.0. See [LICENSE](./LICENSE).
