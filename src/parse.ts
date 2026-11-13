export interface ProtectedFact {
  text: string;
  caveat: boolean;
  origin: "marker" | "url";
}

export interface ParsedSource {
  plain: string;
  facts: ProtectedFact[];
}

export type FoldKind = "details" | "thread" | "none";

export interface ParsedRewrite {
  raw: string;
  visible: string;
  fold: string;
  foldKind: FoldKind;
  foldClosed: boolean;
}

const MARKER_PATTERN = /\[\[(!?)([\s\S]+?)\]\]/g;
const URL_PATTERN = /https?:\/\/[^\s<>()[\]]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?'"`]+$/;
const DETAILS_OPEN = /^\s*<details>/i;
const DETAILS_CLOSE = /<\/details>/i;
const THREAD_LINE = /^Thread:\s*$/;

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function normalise(text: string): string {
  return collapseWhitespace(text).toLowerCase();
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token))
    .length;
}

export function extractUrls(text: string): string[] {
  const urls: string[] = [];
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(TRAILING_PUNCTUATION, "");
    if (!urls.includes(url)) {
      urls.push(url);
    }
  }
  return urls;
}

export function parseSource(raw: string): ParsedSource {
  const facts: ProtectedFact[] = [];
  const seen = new Set<string>();

  function add(fact: ProtectedFact): void {
    const key = normalise(fact.text);
    if (key.length === 0 || seen.has(key)) {
      return;
    }
    seen.add(key);
    facts.push(fact);
  }

  for (const match of raw.matchAll(MARKER_PATTERN)) {
    const body = match[2] ?? "";
    add({
      text: collapseWhitespace(body),
      caveat: match[1] === "!",
      origin: "marker",
    });
  }

  const plain = raw.replace(
    MARKER_PATTERN,
    (_whole: string, _bang: string, body: string) => body,
  );

  for (const url of extractUrls(plain)) {
    add({ text: url, caveat: false, origin: "url" });
  }

  return { plain, facts };
}

export function parseRewrite(raw: string): ParsedRewrite {
  const lines = raw.split(/\r?\n/);
  const foldStart = lines.findIndex(
    (line) => DETAILS_OPEN.test(line) || THREAD_LINE.test(line),
  );

  if (foldStart === -1) {
    return { raw, visible: raw, fold: "", foldKind: "none", foldClosed: false };
  }

  const startLine = lines[foldStart] ?? "";
  const foldKind: FoldKind = DETAILS_OPEN.test(startLine)
    ? "details"
    : "thread";
  const visible = lines.slice(0, foldStart).join("\n");

  if (foldKind === "thread") {
    const fold = lines
      .slice(foldStart + 1)
      .join("\n")
      .trim();
    return { raw, visible, fold, foldKind, foldClosed: true };
  }

  const block = lines.slice(foldStart).join("\n");
  const fold = block
    .replace(/<summary>[\s\S]*?<\/summary>/i, "")
    .replace(/<\/?details>/gi, "")
    .trim();
  return {
    raw,
    visible,
    fold,
    foldKind,
    foldClosed: DETAILS_CLOSE.test(block),
  };
}
