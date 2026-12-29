# B6 — Regression gate, Edge + U7
29.12.2026. **Automated PASS; DEVICE / OWNER ACCEPTANCE OPEN.** Not a release.
Pinned main Edge index: 39505bdcb03bbd49ebb433bfc4ec5fcdf64ec4e8. B5 commit ff183e7dcecf1800c20d3e3682632973c5143b03, index blob 7efb897eba4282e7995eec8984926f9485ae5cca. B6 fixed index blob 0ec07c12a3864327854b2bbbed3d6065126f1d3d (SHA-256 d50c775d135fe77ad275b29c47b7a7e5b7fddbd335f1b6ec7174704b975fcb1f).

## Regression uncovered and corrected
The native Canvas2D harness invokes actual level-button handler Ls[mode].onclick(), then sets camera/zoom via engine fields. On switching to surface after underground, both original Edge and B5 throw TypeError on width with sparse ci=[empty,empty,empty,canvas]. ss(index,...) lazily allocates buffers; tn() previously iterated every slot and attempted to resize undefined. Minimal exact replacement, occurring once:
```diff
-for(let x of ci)oi(x,1,1)
+for(let x of ci)if(x)oi(x,1,1)
```
No other index bytes changed. Candidate SW cache version updated to mpb5-0ec07c12a386 (keeps candidate-only cleanup namespace). Main game unchanged. Reproduction is in a native Canvas2D environment with DOM stubs, not an interactive browser; a real-browser check remains required.

## Executed (after correction)
- 14/14 pinned prior regression scripts passed; U2 geometry and deterministic state equivalence against both Edge and U7, U3 model and native canvas, U4 both stairs (30 risers each, both corridors, parked/resumed AI, iso and perspective match), U5 full/optimized 12 comparisons with zero differing pixels, U6 trains, U7 5 lifecycle cycles, L7.7c atlas/animation, isolated and rest tests, L7.7b full-day model Edge and B6 hashes identical. 640 walk cells, 308 unique micro-animation cells. Logs in results.json; same time and model, not real-device performance.
- 28 native frames from both ends × both signs × combined/underground × three cameras + 4 surface cases; all fixed candidate completed. B5 with explicitly instrumented sparse slots allocated by harness matches all 28 PNG hashes exactly (no visual change due to fix). Original Edge fails transition; when explicitly instrumented the same way, 4 surface images pixel-identical to candidate and the other 24 differ; this is not proof of visual parity. This matrix hides people and is not a full screenshot of the browser UI.
- 6 service-worker scenarios passed on exact source/files in a simulated worker environment: fresh cache, activation and old candidate-only cleanup, offline index/root/assets byte-exact without network, bypass other-origin and POST, failed offline update, successful update + offline navigation. Real install/update/CacheStorage and mobile Safari not tested.

## Reproduce
Use a clone with commits ff183e7d, dcf542c8 and 9445356a reachable, from repo root while checked out at B6. Native Canvas dependency @napi-rs/canvas must already be available (NODE_PATH if needed). No dependencies added to game. Bash/Node/Python for testing only. Supply a directory containing exact L75 crowd.png, poses.png, special.png (from owner-approved MetroPunk_L75.zip); hashes in reproduce.sh. No screenshots committed (source-only).
```bash
bash metropunk/audits/architecture-readiness/b6/reproduce.sh /absolute/path/to/l75 /absolute/path/to/new-scratch
```
The script sets up scratch inputs, runs the pinned tests, reproduces the Edge/B5 defect, compares B5/B6 28 frames and checks SW. Edge and B5 render comparison requires the explicit harness-only mask flag; never enable in production.

## Remaining B6 gates
1. Real browser on ZX-NOTE: start/load, UI switch surface/combined/underground, both directions, all 3 cameras, walls/columns/benches and cutaway owner visual check, both stairs, mouse/touch, possession controls and restore, resident selection. U7 known limitations remain (no boarding; route ends before pavilions; incomplete collision for all geometry; not all dynamic world edits invalidate geometry cache).
2. PWA actual install/update/repeat offline, same-origin on each isolated candidate, no shared production cache. iPhone on trusted secure origin, mobile input/visibility.
3. Matched same-device performance (10 minutes each, p95/p99, pauses >50ms, memory). Native elapsed test durations not a proxy. Owner acceptance.
4. Only after acceptance explicitly authorize promotion; other independent modules not integrated in B6. Do not publish or select graphics stack here.
