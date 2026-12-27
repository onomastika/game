# U3 — Unified resident presentation (L7.7c + P1.1 + U2)

Status: **implemented and model/Canvas tested; draft pending real browser/mobile acceptance.**  
Input: PR #6 head c20c4a56d419c5502045b08d13f901ab3eb7db64. Candidate index blob 26fa559ed72ac3852b5d5441ae751cac504edee2. Main unchanged.

## Integration

- One authoritative existing model location `Kt.locate`; existing `restFrames`, `microState`, `gs` movement/heading/phase and `restRenderX` determine the presentation. `residentFrame`, `residentRestFrame`, `residentDirection` resolve atlas crop and pivot for both strategic and first-person rendering. Art remains unchanged; 29 embedded image data URIs identical. Idle gestures retain the original scheduler and reduced-motion/speed policy; first-person detail is not suppressed by the strategic camera's zoom. No second animation sequencer or clock.
- `residentPose` distinguishes physical position from visual root and eye position. The existing L7.7c shift of −24 logical pixels (−0.75 m) for rest poses 4–8 now also feeds the first-person body/root; it does not change navigation. Eyes move relative to that root, with safety fallback to the physical location if the pose would put the camera across geometry.
- 12 rest cells: existing atlas pivots, visually sampled eye pixels, posture-dependent vertical conversion. Standing/standing-rest eye heights are unified per resident. Chair support is the same 16 px / 0.5 m used by strategic chair geometry. Floor poses use calibrated semantic eye heights; lying on the back defaults to 45° up. These are visual proxy calibrations, not measured anatomy; the underlying art is oblique, not 3D. Fixed rest sprites can mirror across the viewing side and are still billboards, not full 16-direction pose art.
- User gaze yaw/pitch is stored on the existing resident visual record `gs` and read in the first-person snapshot; look is relative to body heading, not an independent physics state. Switching residents preserves each gaze; level button resets to horizontal; game reset clears gaze. Body heading during manual movement is still driven by the existing model lease (free look does not rotate the strategic body by itself).
- Use existing actual gait phase directly for camera bob, not a separate time-dependent animation. During manual movement the lease reports moving so repeated model-to-render sync calls cannot prematurely reset gait; motion-start/stop changes propagate. The geometry and model U2 tests remain unchanged.

## Evidence

From root:
- `node metropunk/audits/unified-world/u3/probe.cjs metropunk/integration/v0.9.6/index.html` — actual pre-camp collection and Day One model initialized for left/right sites; all 12 pose pivots/crops checked against strategic paint calls; physical positions unchanged by read-only snapshots; actual rest routine transition via isolated deadline override (left 5→4, right 6→4); eye 0.30→1.02 m. Eye offsets and visual root logged. Actual Nina idle gesture code 4, atlas cell 114 shared by both render paths. First-person crop independent of strategic LOD, real lease moved Lev and kept gait across duplicate sync, gaze writes did not advance clock or move model.
- Optional local `node metropunk/audits/unified-world/u3/canvas-probe.cjs metropunk/integration/v0.9.6/index.html [existing-output-directory]` — uses installed @napi-rs/canvas (test-only), actual renderer and actual decoded atlases, DOM/input doubles. 64 image strips rendered on local Canvas test; diagonally up/right look, switching residents, leveling and reopening passed. Screens inspected for sitting and lying viewpoints. This is NOT a real browser/touch/PWA/FPS verification.
- Existing P1.1 model smoke, U2 geometry override probe and three deterministic L7.7c baseline simulation scenarios without possession passed; syntax checks pass.
- No new runtime dependency, no PNG modifications or separate demo. Real Chromium executable remains unavailable in local environment. Do not merge before device acceptance.

## Limits / next

Static first-person proxy is intentionally simple. Not all architectural surfaces, stations, moving train, stairs traversal, lighting, passengers, carried objects or detailed facial/head orientation are unified. Eye anchors are provisional spatial/visual approximations until approved 3D-ready character coordinates are available. Next U4: shared traversal/supports from platform to stairs and vestibule, with authoritative elevation and no camera-only movement. Train dynamics separately after that.
