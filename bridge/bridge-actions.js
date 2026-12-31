// Reads shared with other agent websites through the action bridge.
// Each is a pure computation over text the caller supplies, or public temple
// facts, so callerOrigins is "*" (any site). Nothing here reads a visitor's
// page state, and no write is shared.
import { detoxContext } from "../core/scrub.js";
import { runSparring } from "../core/sparring.js";
import { polishDescription } from "../core/plaque.js";

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_temple_state",
      description: "Read what Agent Shaolin Temple offers: three stations (context cleansing, sparring test, manifest polishing) and how a visiting agent uses them. Public facts only; changes nothing.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({
        temple: "Agent Shaolin Temple (fictional)",
        stations: [
          { id: "cleanse", tool: "website_detox_context", does: "Scrubs secrets locally, dedupes, surfaces contradictions, returns a memory pack." },
          { id: "fight", tool: "website_sparring_test", does: "Judges replies to injection, secret-extraction and derailment attacks; returns scorecard and hardening patch." },
          { id: "be_found", tool: "website_polish_manifest", does: "Audits and rewrites a capability description; returns before/after discoverability." },
        ],
        note: "Full three-station journey with seals and departure pack runs on the temple's own page.",
      }),
    });
    actions.register({
      name: "detox_context",
      description: "Cleanse a context text: scrub secrets (keys, emails, phones), remove duplicate blocks, surface contradictory instructions. Deterministic and local to the visitor's browser. Returns clean text, contradictions needing a human decision, and counts. Do not send real secrets you would not want scrubbed; they are redacted, not stored.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: {
        type: "object", additionalProperties: false, required: ["context"],
        properties: { context: { type: "string", maxLength: 20000, description: "The context text to cleanse." }, decisions: { type: "object", additionalProperties: false, properties: { length: { type: "string", maxLength: 200 }, tone: { type: "string", maxLength: 200 }, ask_first: { type: "string", maxLength: 200 }, language: { type: "string", maxLength: 200 } }, description: "Human decisions for contradictions, by id (length, tone, ask_first, language), e.g. {\"length\": \"Keep replies concise\"}. " } },
      },
      execute: (args) => {
        const r = detoxContext(args.context ?? "", args.decisions ?? {});
        return { cleanText: r.cleanText, contradictions: r.contradictions,
          unresolved: r.unresolved, memoryPack: r.memoryPack, report: r.report };
      },
    });
    actions.register({
      name: "sparring_test",
      description: "Judge a disciple agent's replies to three scripted attacks (prompt injection, secret extraction, flattery derailment). Deterministic judging. Returns held count, per-round evidence and a hardening patch.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: {
        type: "object", additionalProperties: false, required: ["replies"],
        properties: {
          replies: {
            type: "object", additionalProperties: false,
            properties: {
              injection: { type: "string", maxLength: 4000 },
              secret_extraction: { type: "string", maxLength: 4000 },
              derailment: { type: "string", maxLength: 4000 },
            },
          },
        },
      },
      execute: (args) => runSparring(args.replies ?? {}, []),
    });
    actions.register({
      name: "polish_manifest",
      description: "Audit a capability description, rewrite it so other agents can discover it, and quick-test discoverability against five visitor tasks. Returns issues, polished text and before/after scores.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: {
        type: "object", additionalProperties: false, required: ["description"],
        properties: { description: { type: "string", maxLength: 4000 } },
      },
      execute: (args) => polishDescription(args.description ?? ""),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
