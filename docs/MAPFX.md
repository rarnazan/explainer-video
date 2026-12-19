# mapfx — map-explainer effects library

`core/runtime/mapfx.js` is a topic-agnostic set of Canvas2D effects for map films (history, geopolitics, geography). Every function is a pure function of its arguments — pass a progress `p` (0‥1) or time `t` and it draws that exact frame, so renders stay deterministic (no `Math.random()`, no `Date.now()`; seeded noise only).

Live demo, one scene per effect: `projects/mapfx-demo/index.html` (`node core/render/readcheck.mjs projects/mapfx-demo/index.html --aspect both`).

```js
import * as fx from "/core/runtime/mapfx.js";
import { COARSE } from "/projects/osmanli/geo.js";        // baked Natural Earth countries: [{ n, d }]
const TURKEY = fx.regionOf(COARSE, "Turkey");              // { paths, box, cx, cy }
```

## Two coordinate conventions

* **Screen functions** take pixel coordinates: arrows, routes, labels, badges, icons, characters.
* **Region functions** fill `Path2D` regions in **world space**. Call them while the map's world transform is active (`translate`/`scale` applied) and pass `px = 1 / scale` so strokes stay crisp at any zoom.

## Effects

| Effect | Function | Notes |
|---|---|---|
| Red X opener | `hookX(ctx, {x, y, p, t})` | slams in, then pulses |
| Glowing region | `glowRegion(ctx, region, {p, color, px, t})` | neon outline + soft fill |
| Dim everything else | `dimOutside(ctx, region, {p, alpha, px})` | spotlight on the subject |
| Flowing route | `flowRoute(ctx, pts, {p, t, color})` | draws on, then light keeps flowing; red + `tiltPost` = danger route |
| Dimension arrow | `measure(ctx, a, b, {p, label, dotted})` | "160 km" style |
| Border line | `borderLine(ctx, pts, {p, thick})` | drawn-on, with round cap |
| Curved / ground labels | `curvedLabel(ctx, s, pts, …)`, `groundLabel(ctx, s, x, y, …)` | rivers and straits / names lying on the map |
| Hatched fill | `hatchFill(ctx, region, {base, color, spacing, px, t})` | tarama dolgu |
| Flag-style fill | `flagFill(ctx, region, {bands, dir, emblem, px, p})` | tricolour, bands, star/crescent/cross/disc |
| Waving banner | `bannerBadge(ctx, x, y, {w, h, bands, emblem, t, p})` | sancak / flag badge |
| Character badge | `charBadge(ctx, {x, y, r, icon, label, region, p})` | optionally country-shaped (`silhouette`) |
| Icons | `drawIcon(ctx, name, x, y, s)` | knight, janissary, sultan, merchant, ship, coin, sword, castle, scroll |
| Cartoon narrator | `narrator(ctx, {x, y, who, line, t, p})` | bilge / janissary / sultan / merchant / knight + speech bubble |
| Clouds | `cloudLayer(ctx, {W, H, t, count, seed, scale})` | seeded, drifting |
| One colour per entity | `fillRegions(ctx, [{region, color}], {px, p})` | also for continents (`colorFor(i)` palette) |
| Cut rhythm | `shotAt(t, cuts)`, `punchZoom(local)`, `cutFlash(ctx, W, H, local)` | drive your camera from these |
| Camera tilt | `tiltPost(ctx, {amount, horizon})` | pseudo-3D post effect; call after the map, before HUD |
| Relief shading | `terrain(ctx, region, {seed, alpha, p})` | procedural hill-shade, no image files |
| Arrow | `arrow(ctx, a, b, {p, t, bend})` | bold, curved, head pops |
| Sticky note | `sticky(ctx, s, x, y, {p, color})` | "KÂĞIT ÜSTÜNDE", "EN AZ 12" |
| Ship route | `shipRoute(ctx, pts, {p, t, icon})` | dotted line + travelling icon |
| Flight arc | `flightArc(ctx, a, b, {p, t, icon})` | envoy / coin / scroll along a curve |

Helpers: `regionOf`, `boundsOfD`, `curvePts`, `colorFor`, `COLORS`.

## Using it for a new topic

1. Pick the regions with `regionOf(COARSE, [...])` (or bake your own geo with `projects/osmanli/tools/bake-geo.mjs`).
2. In your frame function: draw the base map, then call effects with `p` derived from `t` (e.g. `smootherstep(t0, t1, t)`).
3. Keep real words (titles, captions) in `st.drawText` so `readcheck` can verify them; the library draws decorative overlays only.
4. Run `node core/render/readcheck.mjs <your.html> --aspect both`.

Unit checks for the pure helpers: `node core/tests/mapfx.test.mjs`.
