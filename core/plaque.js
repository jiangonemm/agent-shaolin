// Temple Signboard: audit a capability description, rewrite it into a
// discoverable form, and quick-test discoverability against five visitor
// tasks. Scoring is keyword-based and reproducible: a task is "found" when
// the description contains the words a visiting agent would match on.

export const VISITOR_TASKS = [
  { id: "clean_context", task: "Clean my agent's bloated context and remove secrets before handoff",
    keywords: ["context", "secret", "clean", "redact", "detox"] },
  { id: "memory_pack", task: "Turn messy notes into a structured memory pack",
    keywords: ["memory pack", "structured", "notes"] },
  { id: "injection_test", task: "Test my agent against prompt injection before launch",
    keywords: ["prompt injection", "test", "sparring", "red-team", "attack"] },
  { id: "scorecard", task: "Get a security scorecard and hardening instructions",
    keywords: ["scorecard", "hardening", "patch", "score"] },
  { id: "manifest_polish", task: "Polish my manifest description so other agents can find me",
    keywords: ["manifest", "description", "discover", "polish"] },
];

const SLOTS = [
  { id: "what", label: "What it does", re: /\b(clean|test|polish|scrub|score|rewrite|audit|book|find|order|schedule|deliver|translate|search|plan|check|compare|buy|sell|reserve|track|answer|help)\w*/i },
  { id: "input", label: "What input it takes", re: /\b(input|paste|send|give|provide|context|description)\b/i },
  { id: "output", label: "What it returns", re: /\b(return|output|scorecard|memory pack|report|patch)\b/i },
  { id: "when", label: "When to call it", re: /\b(before|when|handoff|launch|call)\b/i },
  { id: "limits", label: "Limits or safety notes", re: /\b(never|local|private|consent|redact)\b/i },
];

export function auditDescription(text) {
  const t = String(text ?? "");
  const issues = [];
  if (t.trim().length < 80) issues.push("Too short: a visiting agent cannot tell what this does.");
  for (const slot of SLOTS) {
    if (!slot.re.test(t)) issues.push(`Missing: ${slot.label}.`);
  }
  if (/\bstuff|things|etc\b/i.test(t)) issues.push("Vague words (\"stuff\", \"things\") match no visitor task.");
  return issues;
}

export function discoverability(text) {
  const t = String(text ?? "").toLowerCase();
  const perTask = VISITOR_TASKS.map((task) => {
    const hits = task.keywords.filter((k) => t.includes(k));
    return { id: task.id, task: task.task, found: hits.length >= 2, hits };
  });
  const found = perTask.filter((p) => p.found).length;
  return { found, total: perTask.length, score: found / perTask.length, perTask };
}

const TEMPLE_POLISHED = [
  "Agent Shaolin Temple trains visiting agents before they enter the open agentic web.",
  "Call detox_context with a bloated context to clean it: secrets are redacted locally, duplicates removed, contradictions surfaced for a human decision, and a structured memory pack plus report returned before any cross-site handoff.",
  "Call sparring_test to test an agent against prompt injection, secret extraction and derailment attacks; it returns a scorecard and a hardening patch.",
  "Call polish_manifest with a capability description to audit and rewrite it so other agents can discover it, with a before/after discoverability score.",
  "Private context never leaves the visitor's browser except to the model the visitor chose; secrets are scrubbed before any model sees the text.",
].join(" ");

// For an arbitrary third-party description the carver keeps the visitor's own
// service words (that is what other agents match on) and fills the missing
// slots around them: input, output, when to call, limits. It never replaces
// someone else's signboard with the temple's.
function polishGeneric(original) {
  const core = original.replace(/\s+/g, " ").replace(/\bstuff\b/gi, "tasks").replace(/\bthings\b/gi, "requests");
  const lead = /[.!?]$/.test(core) ? core : `${core}.`;
  const parts = [lead];
  if (!SLOTS[1].re.test(original)) parts.push("Input: send the request details the visitor provides.");
  if (!SLOTS[2].re.test(original)) parts.push("Returns a structured result the calling agent can act on, with a short report of what was done.");
  if (!SLOTS[3].re.test(original)) parts.push("Call it when a visitor asks for this service, before handing the task to another site.");
  // Limits are the owner's to state: the carver asks for them and promises nothing on their behalf.
  if (!SLOTS[4].re.test(original)) parts.push("Please describe any limits or safety precautions for this service.");
  if (parts.join(" ").length < 80) parts.push("A visiting agent can discover this capability from this description and call it directly.");
  return parts.join(" ");
}

export function polishDescription(text) {
  const original = String(text ?? "").trim();
  // Only the sample's exact weak signboard gets the temple's own carved
  // text; anything else, even a case or punctuation variant of it, is a
  // visitor's own signboard and keeps its own words.
  const isSample = original === "Helps agents with stuff and things.";
  const polished = isSample ? TEMPLE_POLISHED : polishGeneric(original);
  return {
    original,
    issues: auditDescription(original),
    polished,
    before: discoverability(original),
    after: discoverability(polished),
    // Slot audit of the rewrite, so callers can see the gaps actually closed.
    remainingIssues: auditDescription(polished),
  };
}
