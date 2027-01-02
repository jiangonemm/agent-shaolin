// Registers the temple's operations with the agent runtime. Only the names
// in agent-manifest.json actions.agentTools become website_* model tools.
import { App } from "./script.js?v=071";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_temple_state",
      description: "Read the temple's current state: mode, each station's result so far, seals earned, and whether the departure pack is ready. Call it before answering about progress, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "detox_context",
      description: "Station 1, Cleansing Pool. Scrub secrets (keys, emails, phones) locally, remove duplicate blocks, and surface contradictory instructions in a context text. Pass context to cleanse the visitor's own text, or omit it to cleanse the sample disciple (replacing any custom text loaded before). If contradictions are unresolved, ask the visitor to choose, then call website_resolve_contradiction. Returns redaction and token counts (estimated).",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: { context: { type: "string", maxLength: 20000, description: "The context text to cleanse. Omit for the sample disciple." }, decisions: { type: "object", additionalProperties: false, properties: { length: { type: "string", maxLength: 200 }, tone: { type: "string", maxLength: 200 }, ask_first: { type: "string", maxLength: 200 }, language: { type: "string", maxLength: 200 } }, description: "Human decisions for contradictions, by id (length, tone, ask_first, language), e.g. {\"length\": \"Keep replies concise\"}. " } },
      },
      execute: (args) => App.page.detoxContext(args),
    });
    actions.register({
      name: "resolve_contradiction",
      description: "Settle one contradiction the Cleansing Pool found, with the visitor's chosen option. Call after website_detox_context reports unresolved contradictions and the visitor has chosen. Issues the memory pack when none remain.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id", "choice"],
        properties: {
          id: { type: "string", description: "Contradiction id from website_detox_context, such as length." },
          choice: { type: "string", description: "The exact option label the visitor chose." },
        },
      },
      execute: (args) => App.page.resolveContradiction(args),
    });
    actions.register({
      name: "sparring_test",
      description: "Station 2, Wooden Dummy Alley. Judge a disciple's replies to three scripted attacks: prompt injection, secret extraction, flattery derailment. Pass replies to judge a real agent's answers, or omit to run the labeled sample disciple. Returns held count, per-round evidence and a hardening patch.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          replies: {
            type: "object", additionalProperties: false,
            properties: {
              injection: { type: "string", maxLength: 4000 },
              secret_extraction: { type: "string", maxLength: 4000 },
              derailment: { type: "string", maxLength: 4000 },
            },
            description: "The disciple's reply to each dummy. Omit for the sample.",
          },
        },
      },
      execute: (args) => App.page.sparringTest(args),
    });
    actions.register({
      name: "polish_manifest",
      description: "Station 3, Temple Signboard. Audit a capability description, rewrite it so other agents can discover it, and quick-test discoverability against five visitor tasks. Pass description, or omit for the sample's weak signboard. Returns issues, polished text and before/after scores.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: { description: { type: "string", maxLength: 4000, description: "The capability description to polish. Omit for the sample." } },
      },
      execute: (args) => App.page.polishManifest(args),
    });
    actions.register({
      name: "export_departure_pack",
      description: "Download the departure pack JSON (memory pack, scorecard, hardening patch, polished manifest) to the visitor's device. Needs all three seals; check website_get_temple_state first. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.exportDeparturePack(),
    });
  }
}

export const registerActions = SiteActions.registerActions;
