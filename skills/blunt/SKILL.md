---
name: blunt
description: Use when a long message is about to go to a human reader (a PR comment, review reply, ticket update, chat post or status note) and the decision risks getting lost. Rewrites it so the decision comes first and the reader gets one clear request. Also drafts a message from a stated intent, and turns a linked PR or ticket into a short status.
---

# blunt

Put the decision first. Ask for one thing. Keep every number, date, link and
safety caveat. Fold the rest away instead of deleting it.

## Modes

Pick the mode from the request. If the request is unclear, use `rewrite`.

| Mode      | Input                                   | Lead label  | Length limit                          | Fold                          |
| --------- | --------------------------------------- | ----------- | ------------------------------------- | ----------------------------- |
| `rewrite` | A long draft message                    | `Decision:` | Visible text at most 50% of the input | Required above 80 input words |
| `draft`   | A note of intent, such as "tell X we Y" | `Decision:` | Visible text at most 120 words        | Optional                      |
| `status`  | A linked PR or ticket, read by you      | `Status:`   | Visible text at most 50 words         | Optional                      |

"Visible text" means everything above the fold. A reader sees it without
clicking anything.

## Output format

Write the message in this order. Put a blank line between parts so they render
as separate paragraphs.

```
Decision: <one sentence: what was decided, or what you recommend>

Ask: <one request: who, what, by when>

- <a fact the reader needs to act on>
- <at most three bullets>

Caveat: <a safety caveat, word for word>

<details>
<summary>Detail</summary>

<everything else worth keeping>

</details>
```

1. **Lead line.** The first line starts with `Decision:` (or `Status:` in
   status mode). It states the outcome, not the topic. "Decision: merge the
   upgrade on Thursday 5 March." Not "Decision: about the upgrade."
2. **Ask line.** Exactly one line starts with `Ask:`. It names who should act,
   what they should do, and by when. It holds at most one question mark. When
   nothing is needed, write `Ask: none.`
3. **No other requests above the fold.** No question marks and no "please",
   "can you", "could you", "would you", "can someone", "let me know" or "need
   you to" outside the Ask line. Move a second question into the fold as an
   open question, or drop it if a later message can carry it.
4. **Facts.** Up to three bullets of numbers, dates and links the reader needs
   to act. Leave out history and reasoning.
5. **Caveats.** Each safety caveat gets its own `Caveat:` line above the fold.
   Copy it word for word. Never shorten, soften or fold a caveat.
6. **Fold.** Put the supporting detail in a `<details>` block for GitHub, a
   ticket tracker or any Markdown surface. For chat, end the message with a
   line that reads `Thread:` and put the detail below it, to post as a thread
   reply. Keep the detail. Cut only greetings, apologies and repetition.
7. **No em dash.** Never use the em dash character (U+2014). Use a colon, a
   full stop or commas instead.

## Protected facts

Some text must survive the rewrite word for word.

- **Marked facts.** The writer can wrap text in `[[double brackets]]`, such as
  `[[4.2.1]]` or `[[2027-01-31]]`. Keep that text exactly, without the
  brackets, either above the fold or inside it.
- **Marked caveats.** `[[!text]]` marks a safety caveat. Keep it exactly, on a
  `Caveat:` line above the fold.
- **Links.** Keep every URL from the input exactly.
- **Unmarked numbers and dates.** Treat them as protected too. Copy them
  exactly and never round them. "212 ms" stays "212 ms", not "about 200 ms".

Remove the brackets from the output. Never invent a fact, a date or an owner.
If the input has no owner or deadline for the ask, write the ask without one
and tell the writer what is missing, outside the message.

## Mode details

### rewrite

1. Find the decision. It is often in the last paragraph.
2. Find the one thing the writer needs from the reader. If there are several,
   keep the one that blocks the decision.
3. Write the lead line, the Ask line, the facts and any caveats.
4. Move everything else that still matters into the fold.

### draft

The input states an intent, such as "tell the team we pause deploys until
Monday because the build cache is broken". Write the message in the output
format. Use only facts from the input. If a fact you need is missing, leave a
`<placeholder>` in angle brackets and say so.

### status

Read the linked PR or ticket. Report its state in one `Status:` line, such as
"Status: approved, waiting on CI." Add an Ask line, or `Ask: none.` Add at most
two bullets, one of them the link. Report only what the PR or ticket shows.
Do not guess at progress it does not record.

## Example

Input (`rewrite`, 160 words, shortened here):

```
Hi both, a long one about the on-call handover. Last night the disk alert on
the worker fleet fired [[three times]] between 01:00 and 03:00. I cleared the
temp directory each time ... [[!Do not run the cleanup script on the primary
node, it deletes the live queue files.]] ... I think we should raise the alert
threshold to [[85%]] for now. Could Priya approve the alert change today? Also
is anyone around on Saturday?
```

Output:

```
Decision: raise the worker disk alert threshold to 85% for now.

Ask: Priya, approve the alert change today.

- The alert fired three times between 01:00 and 03:00.

Caveat: Do not run the cleanup script on the primary node, it deletes the live queue files.

<details>
<summary>Detail</summary>

- I cleared the temp directory after each alert.
- Open question: who covers Saturday.

</details>
```

## Check your output

Before you send, confirm:

1. The first line is the decision or status.
2. There is one Ask line and no other request above the fold.
3. Every marked fact, every link and every caveat is present, with brackets
   removed.
4. Caveats are above the fold.
5. The visible text is within the mode's length limit.
6. There is no em dash.

The `blunt-eval` evaluator in this repository checks all six rules.
