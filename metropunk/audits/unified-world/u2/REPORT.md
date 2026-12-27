# U2 — Unified Geometry | Integration 0.9.6 L7.7c + P1.1

**Status: implementation and model verification complete; visual/device acceptance pending.**  
Input main e6ee4eb24691b7d369f2ddde6d7c57d0e6861d27, L7.7c index blob 0549f32261b9525d13f8bb26313b4c92060fc602. Prior P1.1 draft head cc16eef2135fe22bc2aa65ccfcfe093ea919383c. Candidate index blob d4244b9a779d8da134a1aaef8eea885e37696889.

## Architecture

- Static canonical geometry lives inside the production game as `worldGeometry`: `platform` (floor record and columns), `benches`, `byId`. Records are in metres, use existing identities and original positions; `Zt` and `xn` are aliases, not separately maintained copies. Frozen at initialization; intentional geometry changes are authored before initialization, not runtime edits.
- Isometric column/bench positioning goes through `worldProject` (32 px/m, original X origin). Primary slab dimensions are read from floor record. Central bench no longer has a separately hardcoded X/Y in drawing/sorting. Column texture variant is tied to stable identity, so moving a column does not select an invalid texture.
- The existing `si` platform navigation consumes `worldBounds` from these records plus existing resident clearance. First-person scene adapter uses the same records for column/bench mesh and sightline obstacles; the original stair paths are still consumed as before. Separate derived render/physics caches are expected and are not a second simulation.
- The P1.1 bridge uses L7.7c rest atlas anchors and reads pre-camp locations from the real gathering model when available. Snapshot sequence follows existing updates, not reads. Existing simulation/poses/animation remain intact. All 29 embedded image data URIs unchanged.
- No new dependencies, art assets, simulation, external calls, or gameplay locations.

## Evidence

From repository root: `node metropunk/audits/unified-world/u2/probe.cjs metropunk/integration/v0.9.6/index.html`. Two isolated VM instances of the actual source; in the second, move the first pillar and central bench by +2 m at geometry construction. Original positions are not edited in the delivered game.
- 80 pillars, 9 benches, 2237 first-person faces; floor 164 × 10 m.
- Pillar X 4→6 m; iso X −2496→−2432 px; first-person X 4→6 m; original and moved collision/line-of-sight checks invert as expected. Art index unchanged.
- Central bench X 78→80 m, iso X −128→−64 px and physical occupancy transfers to new location.
- Existing P1.1 model smoke passes (lease, movement, pause, expiry, continuity, occupancy, AI exclusion, world advance).
- Three deterministic baseline L7.7c simulation scenarios (0, 9, 26) unchanged without possession. JS syntax checks pass.
- Chromium startup attempt failed because the actual executable is missing; no screenshot, real browser/mobile FPS, or input acceptance claimed.

## Boundaries / next step

Only platform slab, columns and benches are unified in this pass. Existing artistic details (texture repetitions, central bench visual depth vs conservative blocking depth, some column markings) stay as visual metadata, not a second set of world positions. First-person mesh remains a simplified representation; stairs, rooms, trains, exterior, camera cutaway, other props and runtime geometry edits are not fully unified. Rest pose eye heights still estimates; visual body offset, pose-aware camera anchor and microgesture atlas selection must be synchronized in U3. No manual traversal beyond existing platform scope. Keep draft until browser acceptance. 
