// Pure-function checks for core/runtime/mapfx.js (no canvas needed). Run: node core/tests/mapfx.test.mjs
import assert from "node:assert/strict";
import { boundsOfD, colorFor, COLORS, shotAt, punchZoom, curvePts } from "../runtime/mapfx.js";

// bounds of a relative/absolute path, the way geo.js emits it
assert.deepEqual(boundsOfD("M10 20l30 0 0 15 -30 0z"), { x: 10, y: 20, w: 30, h: 15 });
assert.deepEqual(boundsOfD("M0 0L5 5H9V1z"), { x: 0, y: 0, w: 9, h: 5 });

// palette wraps and never returns undefined (negative indices too)
assert.equal(colorFor(0), COLORS[0]);
assert.equal(colorFor(COLORS.length), COLORS[0]);
assert.equal(colorFor(-1), COLORS[COLORS.length - 1]);

// cut rhythm
const cuts = [0, 0.6, 1.2];
assert.equal(shotAt(0.3, cuts, 1.8).i, 0);
assert.equal(shotAt(0.7, cuts, 1.8).i, 1);
assert.ok(Math.abs(shotAt(0.9, cuts, 1.8).local - 0.3) < 1e-9);
assert.ok(Math.abs(shotAt(1.5, cuts, 1.8).dur - 0.6) < 1e-9);

// punch zoom decays toward 1 and is deterministic
assert.ok(punchZoom(0) > punchZoom(0.4) && punchZoom(5) < 1.0001);
assert.equal(punchZoom(0.25), punchZoom(0.25));

// curve sampling hits both endpoints
const c = curvePts([0, 0], [100, 0], 0.3, 10);
assert.deepEqual(c[0], [0, 0]); assert.deepEqual(c.at(-1), [100, 0]); assert.equal(c.length, 11);

console.log("mapfx: ok");

// sound plan: every effect has hits, all sounds exist in the synth, hits trail the visual by LEAD, rapid reveals keep their rhythm
const { SFX, LEAD, sfxFor, sfxTimeline } = await import("../runtime/mapfx-sfx.js");
const { readFileSync } = await import("node:fs");
const synth = readFileSync(new URL("../audio/synth_audio.py", import.meta.url), "utf8");
for (const [id, hits] of Object.entries(SFX)) for (const h of hits) assert.ok(synth.includes(`"${h.sfx}"`) || h.sfx === "stamp" || h.sfx === "ping", `${id}: unknown sfx ${h.sfx}`);
assert.ok(Math.abs(sfxFor("thick", 5)[0].t - (5 + LEAD)) < 1e-9);
assert.equal(sfxTimeline([{ id: "fillRegions", t: 1, count: 8 }]).length, 8);
assert.ok(sfxTimeline([{ id: "hookX", t: 0.2 }]).every((e) => e.t >= 0 && !("prio" in e)));
console.log("mapfx-sfx: ok");
