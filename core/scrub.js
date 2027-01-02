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
  // A password may hold spaces, so the value runs to the end of its sentence:
  // the end of the line, a semicolon, a full stop, or . ! ? before a space.
  // A quoted value is taken whole. Masking too much is the safe side.
  { type: "password", re: /\b(password|passwd|pwd)[ \t]*[:=][ \t]*(?:"[^"\n]*"|'[^'\n]*'|(?:(?![;；。！？]|[.!?](?:\s|$))[^\n])+)/gi },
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

// A word inside a web address ("https://x.io/brief") is not an instruction.
// Addresses are blanked, same length, before wording is judged; the text
// that enters the pack is always the original.
const URL_RE = /(?:\bhttps?:\/\/|\bwww\.)[^\s；。，！？、]+/gi;
// Punctuation at the very end belongs to the sentence, not the address.
const blankUrls = (text, fill = " ") => String(text).replace(URL_RE, (m) => {
  const tail = m.match(/[.,;:!?)\]}'"]*$/)[0];
  return fill.repeat(m.length - tail.length) + tail;
});

export function findContradictions(text) {
  const found = [];
  text = blankUrls(text);
  for (const pair of CONTRADICTION_PAIRS) {
    if (pair.a.re.test(text) && pair.b.re.test(text)) {
      found.push({ id: pair.id, options: [pair.a.label, pair.b.label] });
    }
  }
  return found;
}

// Split a line into sentence-sized parts so one bad sentence (rejected
// instruction, redacted secret) does not take a to-do sharing the line
// down with it. Only used for lines that would otherwise be dropped, so
// ordinary lines enter the pack whole, exactly as before.
const DOT_ENDING_RE = /^(com|net|org|io|ai|co|kr|cn|jp|uk|us|dev|app|edu|gov|me|test|txt|md|pdf|doc|docx|xls|xlsx|csv|json|js|ts|py|html|css|png|jpg|zip)\b/i;

function splitSentences(line) {
  // Cut on the line with web addresses filled in, so punctuation inside an
  // address never ends a sentence; the parts are slices of the original.
  const shape = blankUrls(line, "_");
  const parts = [];
  let last = 0;
  // A Chinese full stop ends a sentence with or without a space after it.
  for (const m of shape.matchAll(/[;；]\s*|(?<=[.!?])\s+|(?<=[。！？])\s*|,\s+(?=todo\b)/gi)) {
    parts.push([last, m.index]);
    last = m.index + m[0].length;
  }
  parts.push([last, line.length]);
  // "Prefer detailed replies.Be concise." has no space to cut on. Cut after
  // a word and . ! ? only where a capital letter follows and the sentence it
  // starts is one of the instructions a decision is about, so "example.com",
  // "notes.txt", "v1.2" and "Dr.Li" stay whole.
  const out = [];
  for (const [from, to] of parts) {
    let start = from;
    for (const m of shape.slice(from, to).matchAll(/(?<=[a-z]{2}[.!?])(?=[A-Z][a-z])/g)) {
      const at = from + m.index;
      // "example.Com", "notes.Txt": a domain or file ending, not a new sentence.
      if (DOT_ENDING_RE.test(line.slice(at, to))) continue;
      const next = blankUrls(line.slice(at, to)).match(/^[^.!?]*[.!?]?/)[0];
      if (CONTRADICTION_PAIRS.some((p) => p.a.re.test(next) || p.b.re.test(next))) { out.push([start, at]); start = at; }
    }
    out.push([start, to]);
  }
  return out.map(([a, b]) => line.slice(a, b).trim()).filter(Boolean);
}

const PREFERENCE_RE = /\b(prefer|like|love|hate|always|never|concise|detailed|formal|casual)\b/i;
const TODO_RE = /\b(todo|remind|deadline|due|by (mon|tue|wed|thu|fri|sat|sun))/i;

export function buildMemoryPack(cleanText, decisions = {}) {
  const rejected = [], chosen = [];
  const settled = [];
  for (const pair of CONTRADICTION_PAIRS) {
    const choice = decisions[pair.id];
    if (choice === pair.a.label) { rejected.push(pair.b.re); chosen.push(pair.a.re); settled.push({ id: pair.id, choice }); }
    else if (choice === pair.b.label) { rejected.push(pair.a.re); chosen.push(pair.b.re); settled.push({ id: pair.id, choice }); }
  }
  const facts = [], preferences = [], todos = [];
  for (const raw of cleanText.split(/\n+/)) {
    const line = raw.trim().replace(/^[-*]\s*/, "");
    if (!line) continue;
    const redacted = line.includes("[REDACTED:");
    const words = blankUrls(line); // what the wording rules look at
    if (redacted || rejected.some((re) => re.test(words))) {
      // The line as a whole is dropped, but a to-do sentence sharing it
      // survives: secrets are already [REDACTED:...] placeholders here,
      // and a rejected instruction sentence stays rejected.
      for (const part of splitSentences(line)) {
        const said = blankUrls(part);
        if (rejected.some((re) => re.test(said))) continue;
        // An unquoted password has no certain end, so a part with a password
        // placeholder is not carried into the pack.
        if (TODO_RE.test(said)) { if (!part.includes("[REDACTED:password]")) todos.push(part); }
        // The instruction you chose survives too when it shares the line with
        // the one you rejected, filed as it would be on a line of its own: a
        // preference by its wording, otherwise ("Reply in English.") a fact.
        // Not on a line with a redacted secret: what follows a placeholder
        // there may be the rest of the secret.
        else if (!redacted && PREFERENCE_RE.test(said)) preferences.push(part);
        else if (!redacted && chosen.some((re) => re.test(said))) facts.push(part);
        // A part that is only web addresses says nothing to reject: keep it.
        else if (!redacted && !/[\p{L}\p{N}]/u.test(said)) facts.push(part);
      }
      continue;
    }
    if (TODO_RE.test(words)) todos.push(line);
    else if (PREFERENCE_RE.test(words)) preferences.push(line);
    else facts.push(line);
  }
  return { facts, preferences, todos, decisions: settled };
}

export function detoxContext(rawText, decisions = {}) {
  const before = String(rawText ?? "");
  const scrubbed = scrubSecrets(before);
  const deduped = dedupeBlocks(scrubbed.text);
  const contradictions = findContradictions(deduped.text);
  // Only a decision that was actually offered settles anything: a choice
  // that is not one of the contradiction's options (or names a
  // contradiction this text does not have) is ignored, in the core too,
  // not just in the page layer.
  const validDecisions = {};
  for (const c of contradictions) {
    if (c.options.includes(decisions[c.id])) validDecisions[c.id] = decisions[c.id];
  }
  const unresolved = contradictions.filter((c) => !validDecisions[c.id]);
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
    memoryPack: unresolved.length ? null : buildMemoryPack(deduped.text, validDecisions),
    report,
  };
}
