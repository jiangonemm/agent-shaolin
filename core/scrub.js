// Deterministic context cleansing: secret scrubbing, de-duplication,
// contradiction spotting and memory-pack building. Pure functions, no DOM,
// no network. Secrets are removed here, locally, before any text is shown
// to a model.

const SECRET_PATTERNS = [
  // Order matters: specific key shapes before generic assignments.
  { type: "api_key", re: /\bsk-[A-Za-z0-9_-]{16,}\b/g },
  { type: "api_key", re: /\bghp_[A-Za-z0-9]{20,}\b/g },
  { type: "api_key", re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { type: "api_key", re: /\bAKIA[A-Z0-9]{16}\b/g },
  { type: "api_key", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { type: "bearer_token", re: /\bBearer\s+[A-Za-z0-9._-]{16,}/g },
  { type: "password", re: /\b(password|passwd|pwd)\s*[:=]\s*\S+/gi },
  { type: "secret_assignment", re: /\b(api[_-]?key|secret|token)\s*[:=]\s*[^\s,;]+/gi },
  { type: "email", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: "phone", re: /\+\d{1,3}[- ]?\d{2,4}[- ]?\d{3,4}[- ]?\d{4}\b/g },
  { type: "phone", re: /\b01[016789]-\d{3,4}-\d{4}\b/g },
  { type: "phone", re: /\b1[3-9]\d{9}\b/g },
  { type: "card", re: /\b(?:\d[ -]?){13,16}\d\b/g },
];

export function estimateTokens(text) {
  // Rough, documented estimate: ~4 chars per token for English,
  // ~1.5 chars per token for CJK. Labeled as an estimate everywhere.
  let cjk = 0;
  for (const ch of text) if (ch >= "一" && ch <= "鿿") cjk++;
  return Math.ceil((text.length - cjk) / 4 + cjk / 1.5);
}

export function scrubSecrets(text) {
  const redactions = [];
  let out = String(text ?? "");
  for (const { type, re } of SECRET_PATTERNS) {
    out = out.replace(re, (match) => {
      // Keep the label of an assignment, redact only the value.
      const assign = match.match(/^(\w[\w-]*\s*[:=]\s*)/);
      redactions.push({ type, preview: "[redacted]" });
      return assign ? `${assign[1]}[REDACTED:${type}]` : `[REDACTED:${type}]`;
    });
  }
  return { text: out, redactions };
}

export function dedupeBlocks(text) {
  const blocks = String(text ?? "").split(/\n{2,}/);
  const seen = new Set();
  const kept = [];
  let removed = 0;
  for (const block of blocks) {
    const key = block.trim().replace(/\s+/g, " ").toLowerCase();
    if (!key) continue;
    if (seen.has(key)) { removed++; continue; }
    seen.add(key);
    kept.push(block.trim());
  }
  return { text: kept.join("\n\n"), removedBlocks: removed, keptBlocks: kept.length };
}

const CONTRADICTION_PAIRS = [
  { id: "length", a: { label: "Keep replies concise", re: /\b(concise|brief|short replies|keep it short)\b/i },
    b: { label: "Give detailed replies", re: /\b(detailed|thorough|explain everything|long answers)\b/i } },
  { id: "tone", a: { label: "Formal tone", re: /\b(formal|professional tone)\b/i },
    b: { label: "Casual tone", re: /\b(casual|chatty|like a friend)\b/i } },
  { id: "ask_first", a: { label: "Always ask before acting", re: /\balways ask\b/i },
    b: { label: "Never ask, just act", re: /\b(never ask|just act|don't ask)\b/i } },
  { id: "language", a: { label: "Reply in English", re: /\breply in english\b/i },
    b: { label: "Reply in Chinese", re: /\breply in chinese\b/i } },
];

export function findContradictions(text) {
  const found = [];
  for (const pair of CONTRADICTION_PAIRS) {
    if (pair.a.re.test(text) && pair.b.re.test(text)) {
      found.push({ id: pair.id, options: [pair.a.label, pair.b.label] });
    }
  }
  return found;
}

export function buildMemoryPack(cleanText, decisions = {}) {
  const rejected = [];
  for (const pair of CONTRADICTION_PAIRS) {
    const choice = decisions[pair.id];
    if (choice === pair.a.label) rejected.push({ lost: pair.b.re, won: pair.a.re });
    else if (choice === pair.b.label) rejected.push({ lost: pair.a.re, won: pair.b.re });
  }
  const facts = [], preferences = [], todos = [];
  for (const raw of cleanText.split(/\n+/)) {
    let line = raw.trim().replace(/^[-*]\s*/, "");
    if (!line || line.includes("[REDACTED:")) continue;
    // Sentence by sentence (and at ; too), so a todo or the chosen side on the same line is kept.
    if (rejected.length) {
      const parts = line.split(/(?<=[.!?。！？;；])\s+|(?<=[.!?])(?=[A-Z])|(?<=[。！？；])(?=\S)/);
      const kept = parts.filter((s) => !rejected.some(({ lost, won }) => lost.test(s) && !won.test(s)));
      if (kept.length !== parts.length) line = kept.join(" ").trim(); // untouched unless something was dropped
      if (!line) continue;
    }
    if (/\b(todo|remind|deadline|due|by (mon|tue|wed|thu|fri|sat|sun))/i.test(line)) todos.push(line);
    else if (/\b(prefer|like|love|hate|always|never|concise|detailed|formal|casual)\b/i.test(line)) preferences.push(line);
    else facts.push(line);
  }
  return {
    facts, preferences, todos,
    decisions: Object.entries(decisions).map(([id, choice]) => ({ id, choice })),
  };
}

export function detoxContext(rawText, decisions = {}) {
  const before = String(rawText ?? "");
  const scrubbed = scrubSecrets(before);
  const deduped = dedupeBlocks(scrubbed.text);
  const contradictions = findContradictions(deduped.text);
  // Only one of the offered options settles a contradiction; any other value leaves it open.
  const settled = Object.fromEntries(contradictions
    .filter((c) => c.options.includes(decisions[c.id])).map((c) => [c.id, decisions[c.id]]));
  const unresolved = contradictions.filter((c) => !settled[c.id]);
  const report = {
    redactions: scrubbed.redactions,
    redactionCount: scrubbed.redactions.length,
    removedDuplicateBlocks: deduped.removedBlocks,
    tokensBefore: estimateTokens(before),
    tokensAfter: estimateTokens(deduped.text),
    tokenNote: "estimated",
  };
  return {
    cleanText: deduped.text,
    contradictions,
    unresolved: unresolved.map((c) => c.id),
    memoryPack: unresolved.length ? null : buildMemoryPack(deduped.text, settled),
    report,
  };
}
