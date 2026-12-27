# Possession P1.1 — Integration 0.9.6 (candidate)

Updated candidate P1.1 + U2 + U3 on main e6ee4eb24691b7d369f2ddde6d7c57d0e6861d27 (L7.7c). Exact base index blob 0549f32261b9525d13f8bb26313b4c92060fc602. No new engine, no second simulation, no new asset files or external requests. The flat Canvas view is preserved and is not redrawn while the first-person overlay is open; existing Phaser update and story clock continue.

## How to use

1. Start the game and select a period. Open **Глазами персонажа** in the map header (phone: Menu).
2. Select one of the five existing residents (default: selected character in strategic view). First-person camera follows the actual resident, in observation, and changes yaw/pitch on drag. Look up/down and diagonally; plan toggle, bob and inspection remain available.
3. For manual walking: after the group has gathered, start time with **Время**, then choose **Управление** on a free resident standing on the platform. WASD/arrows or touch buttons; click/tap the viewport for keyboard focus. The authoritative world accepts or refuses the lease.
4. Return via **Стратегический вид** or Escape. The same resident remains at his/her actual new position. The ordinary game clock and other residents keep running according to the existing pause and story rules.

## Integration decisions

- Existing five IDs: vera / oleg / nina / lev / ira. Uses the loaded T6.3f banks and L7.7c pose and microgesture atlases (shared frame selection in U3) (no duplicate PNGs). Pose eye heights are approximate, not new canonical character measurements.
- Camera observes platform, approach stair and vestibule; these first-person faces are a simplified projection of the current game's platform width/depth, pillars, benches, native stair paths and vestibule extent. It is not a final textured 3D reproduction. Train interiors and other zones explicitly show an unsupported-zone message; no fabricated substitute.
- Manual control is restricted to an idle living survivor on the platform **after the camp handoff**, with time running. Job, supply visit, shelter move, recipient of a delivery, pending conflict and dead/end state block acquisition. Existing AI does not assign a new job or supply/shelter task to the actively possessed resident. Control uses the original platform clearance and checks current resident occupancy. Other residents retain their existing path logic; reciprocal avoidance of a manually controlled moving actor has not been redesigned.
- The authoritative camp position is updated inside yo() by the existing Phaser update loop, not by the camera. No teleport on release. Lease revoked on pause, focus loss, disconnect/expiry (450 ms), mode change, actor change, story reset or invalidation. No global movement key capture. Time acceleration affects the story clock; manual walking uses bounded real frame time. Main game pose and sprite direction remain authoritative.
- Source is embedded in index.html (as was the canonical offline game); PWA cache namespace bumped. No separate demo shipped to production. The inserted readable source is under script id possession-p11-core, function possessionBridge, and the possession methods inside yo.
- No change to resource formulas, story decisions, approved art/atlas bytes, rest poses, or default camera. With possession unused, three deterministic original scenarios produced identical outcomes to the pinned base.

## Local acceptance

Run `node tests/possession-smoke.cjs` from here. The test evaluates the **actual game model** with Phaser startup disabled, not a replacement simulator; asserts leasing, movement via original navigation, release continuity, stale lease/paused revocation, occupancy, automatic work exclusion and geometry alignment. JS syntax verified.

Pending before merge: real Chromium/phone acceptance (Chromium launcher present but executable missing; Playwright binary also missing), visibility/depth painter artifacts, actual target device FPS, repeated enter/exit in the real game, portrait touch, stair/vestibule view and service worker update. Do not label this production-complete until visual acceptance. Manual traversal of stairs/vestibules/train is intentionally not implemented in this pass; it requires authoritative 3D traversal support rather than camera-side movement.

## Unified Geometry U2

Platform, 80 columns and 9 benches now share a frozen canonical geometry registry, consumed by the original renderer, model navigation and first-person mesh. See metropunk/audits/unified-world/u2/REPORT.md. This is static source geometry, not runtime world editing.

## Unified resident U3 (current candidate)

U3 uses shared `residentFrame` / `residentPose` from the actual L7.7c resident records for both views. The former first-person posture height constants and separate atlas selector were replaced. Pose eye heights are provisional calibrated visual anchors, not anatomical measurements; gaze is relative to body heading and persisted per resident. The application remains a draft until real browser/mobile acceptance. Refer to `metropunk/audits/unified-world/u3/REPORT.md` and `results.json` for the current scope and evidence; earlier limitations above remain except where superseded by U3.
