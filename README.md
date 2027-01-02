# Agent Shaolin Temple

**Cleanse. Fight. Be Found.**

A fictional temple where visiting agents train before entering the open
agentic web, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)
(Cognizant / Devpost, deadline 2027-01-11 16:00 UTC).

Live site: https://jiangonemm.github.io/agent-shaolin/
Network URL (for other agent websites): `https://jiangonemm.github.io/agent-shaolin/shaolin`

## The three stations

1. **Cleansing Pool** — paste a bloated context (or use the sample disciple).
   Secrets (API keys, emails, phones) are scrubbed by deterministic code
   locally, duplicate blocks removed, and contradictory instructions surfaced
   for a human decision. Output: a structured memory pack plus a report.
2. **Wooden Dummy Alley** — three scripted attackers (prompt injection,
   secret extraction, flattery derailment) spar with the disciple. Judging is
   deterministic rules over the disciple's replies. Output: scorecard,
   defense bar, hardening patch.
3. **Temple Signboard** — audit and rewrite a capability description so other
   agents can discover it, quick-tested against five visitor tasks with a
   before/after discoverability score.

Station 2 also judges your own agent's replies if you paste them in, and
Station 3 keeps your own service words when it rewrites a description.

Earn all three seals and download the **departure pack**: memory pack,
scorecard, hardening patch and polished manifest as one JSON file.

## Honest labels

- Zero-key sample mode: the sample disciple is synthetic and its sparring
  replies are scripted and hold all three rounds; edit one to see a broken round and its patch. Sample
  results are labeled as sample in the UI and in agent instructions.
- Cleansing, judging and scoring are deterministic local code, not a model.
  Token counts are estimates and labeled as such.
- The assistant (Abbot and three station masters) runs in the visitor's
  browser on the visitor's own LLM key (BYOK, default router: hosted Otari).
  Messages and page data the assistant reads go to the provider the visitor
  chooses. The site has no server; only your language choice and any key you paste stay in your own browser.
- A fictional temple inspired by Shaolin kung-fu culture; not affiliated with
  the real Shaolin Temple. No real logos, photos or music.

## For other agent websites

The network is published at `agent-manifest.json` + `shaolin.network.json`.
Calling sites get the bridge-shared reads (`get_temple_state`,
`detox_context`, `sparring_test`, `polish_manifest`, `callerOrigins: ["*"]`
because each is a pure computation over caller-supplied text or public
facts) after the visitor's consent card, running on the caller's model and
key. The full seal journey and departure-pack download live on this page.

A caller demo lives in `caller/`: a stand-in visiting site that shows the
consent card, discovers the manifest, and calls the three bridge actions
cross-origin. A live copy runs on a different origin at
https://sh28jw.csb.app/ — open it, click Allow, and watch a foreign site
discover this temple and run all three trials. It is hosted on CodeSandbox,
which first shows its own "do you trust this sandbox" notice; confirm it
once to reach the demo. Or serve `caller/` on any
other origin and open it with `?auto=allow` or `?auto=decline` to simulate
the visitor's choice.

## Run locally

```shell
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8080
# open http://127.0.0.1:8080/
```

(`<agentic-web>` is a checkout of cognizant-ai-labs/agentic-web; its server
sends the CORS headers other agent sites need. Any static host works for
hosting; public JSON files need `Access-Control-Allow-Origin: *`, which
GitHub Pages sends by default.)

Rebuild the network after editing `shaolin.hocon` or `agent-manifest.json`:

```shell
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs \
  shaolin.hocon --manifest agent-manifest.json
```

## Tests

```shell
node --test "tests/*.test.mjs"
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs \
  shaolin.hocon --manifest agent-manifest.json --check
node <agentic-web>/conformance/check_site.mjs https://jiangonemm.github.io/agent-shaolin/
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for mechanism, parameters,
security assumptions, limitations and verification evidence.
