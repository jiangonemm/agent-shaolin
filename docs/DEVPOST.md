# Devpost submission draft — Agent Shaolin Temple

> Draft only, not submitted. Deadline 2027-01-11 16:00 UTC.
> Site: https://jiangonemm.github.io/agent-shaolin/
> Network URL: https://jiangonemm.github.io/agent-shaolin/shaolin
> Repo: https://github.com/jiangonemm/agent-shaolin

## Tagline

Cleanse. Fight. Be Found. A fictional temple where visiting agents train
before entering the open agentic web.

## Inspiration

The open agentic web creates three new problems for every agent that joins
it. Context crosses site boundaries, so secrets ride along. Other agents'
text is untrusted, so prompt injection is a launch risk, not a theory. And
discovery runs on manifest descriptions, so a vague signboard means nobody
ever calls you. Shaolin Temple is where disciples train before leaving the
mountain; our temple gives agents the same three stations.

## What it does

1. **Cleansing Pool** — paste a bloated context (or use the sample
   disciple). Deterministic code scrubs API keys, emails and phone numbers
   locally, removes duplicate blocks, and surfaces contradictory
   instructions for a human decision — the temple never settles them itself.
   Output: a structured memory pack and a report.
2. **Wooden Dummy Alley** — three scripted attackers (prompt injection,
   secret extraction, flattery derailment) spar with the disciple. Judging
   is deterministic rules over the actual replies, with a defense bar,
   scorecard and hardening patch. You can also paste your own agent's
   replies and have them judged.
3. **Temple Signboard** — audits a capability description, rewrites it
   keeping the owner's own service words, and quick-tests discoverability
   against five visitor tasks with a before/after score.

Earn all three seals and download the departure pack: memory pack,
scorecard, hardening patch and polished manifest as one JSON.

Other agent websites can call the temple too: the bridge shares
`detox_context`, `sparring_test`, `polish_manifest` and `get_temple_state`
as read-only pure computations, after the visitor's consent card, running on
the caller's model and key.

## How we built it

Static site on GitHub Pages, no backend. The agent network
(`shaolin.hocon` → `shaolin.network.json`, four resident agents: Abbot and
three station masters) is built with the official `build_network.mjs` and
runs on the reference browser runtime, copied unchanged. The three cores
(scrubbing, sparring judging, signboard scoring) are pure deterministic
functions shared by the page, the bridge and the Node test suite — no model
decides whether a secret was scrubbed or a dummy was survived. Zero-key
sample mode walks the whole journey with a labeled synthetic disciple;
talking to the Abbot uses the visitor's own LLM key (BYOK, default router
hosted Otari).

## Challenges

- Making the sample honest: scripted replies are labeled everywhere, token
  counts are labeled estimates, and the page states plainly what goes to
  the visitor's chosen provider instead of claiming nothing leaves the
  browser.
- A schema bug (`decisions` with `additionalProperties` as a schema) made
  the runtime refuse every bridge action at registration — peer sites
  could not call the temple at all. We found it by simulating a real
  cross-origin caller, fixed the schema, and added a regression test that
  registers all actions through the runtime validator.
- Signboard polishing first rewrote everything into temple copy; it now
  keeps each visitor's own service words and fills the missing slots.

## Accomplishments

- Full three-station journey in zero-key sample mode, ending in a
  downloadable departure pack.
- Verified cross-origin peer calling: a caller page on a different origin
  discovers the manifest, shows a consent card, and calls all three bridge
  actions; declining contacts nothing, and neither the planted secret nor
  undeclared `sly_data` fields appear in any result.
- Official conformance file checks pass; `check_partner` confirms the
  network is callable from other sites. (Final live conformance line to be
  updated before submission.)

## What we learned

Deterministic cores make agent services trustworthy: scrubbing, judging and
scoring that a reviewer can reproduce beat a model's opinion of itself.
Consent and private-context boundaries are features visitors can see, not
fine print.

## What's next

- Live second-origin caller demo deployed on its own domain.
- More contradiction pairs and secret patterns; sparring rounds for tool
  misuse.
- A graduation registry so temples can recognize each other's seals.

## Built with

JavaScript, HTML, CSS, the Cognizant agentic-web reference runtime,
Mozilla Otari (default LLM router), GitHub Pages.

## Honest labels

Fictional temple inspired by Shaolin kung-fu culture; not affiliated with
the real Shaolin Temple, no real logos/photos/music. Sample disciple and
its sparring replies are synthetic and labeled. Scrubbing is pattern-based
hygiene, not a guarantee. Sparring judges three scripted attacks, not
general robustness.


## Otari feedback (for submission form)

- Otari account email: <JIANG to fill>
- Problem faced: Free hackathon credits were limited to the first 100 registrants; registering later left a $0.00 balance with requests refused, so we could not test with hosted Otari and used the free OpenRouter model instead. A small starter credit for all registrants would help late joiners.

## Submission record

- Submitted 2027-01-01 to Open Agentic Web Challenge: https://devpost.com/software/agent-shaolin-temple
- Demo video (public, burned + SRT subtitles): https://youtu.be/_xxwY_5nKjU
- Devpost form had no Otari email/feedback fields; feedback not submitted.
- Editable until 2027-01-11 16:00 UTC.
