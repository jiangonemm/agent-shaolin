import { test } from "node:test";
import assert from "node:assert/strict";
import { ActionRegistry } from "../runtime/actions.js";
import { registerActions as registerBridge } from "../bridge/bridge-actions.js";
import { registerActions as registerSite } from "../site-actions.js";

// Regression: a decisions schema with additionalProperties as a schema (no
// properties) made the runtime refuse every bridge action at registration,
// so peer sites could not call the temple at all. Registering through the
// real runtime registry catches that class of bug.
test("bridge and site actions register through the runtime validator", () => {
  const bridge = new ActionRegistry();
  registerBridge({ register: (d) => bridge.register({ base: "https://temple.example/bridge", network: "shaolin" }, d) });
  assert.equal(bridge.entries.size, 4);

  const site = new ActionRegistry();
  registerSite({ register: (d) => site.register({ base: "https://temple.example", network: "shaolin" }, d) });
  assert.equal(site.entries.size, 6);
});
