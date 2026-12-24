# MetroPunk — Environment Core v0.5 integration experiment (v0.6)

Status: research only; no new decisions approved. No changes to approved station geometry or production models.

The experiment combines Environment v0.5, Human v0.2 physiology (v0.3 forecast adaptation), Resource v0.10 finite-source/target policies (optional earlier risk cache), and M03 v0.2/Core v0.1 task contract. It is a synthetic research fixture, not an engineering or medical model or a port of later Simulation Core v0.7.

## Files
- `metropunk_environment_integration_v06.py`: original experimental simulator, Python 3.10+ and NumPy.
- `metropunk_environment_integration_v06_results.json.gz`: original full JSON results, lossless gzip.
- `metropunk_environment_v05.py`: original isolated environment simulator, used for smoke parity.
- `SESSION_CONTEXT_MetroPunk_Environment.md`: original v0.5 session context (prior experiment); this README summarizes the subsequent integration.

## Reproduce / inspect
Run `python metropunk_environment_integration_v06.py` in this directory with NumPy installed. This regenerates the full JSON, including standalone 24-hour and minute-step follow-ups. Alternatively decompress the archived original using `gzip -dk metropunk_environment_integration_v06_results.json.gz`.

Original uncompressed JSON: 6,537,603 bytes; SHA-256 `e311f314b2c75a60cae4262125e531b51e5c231de7e34448b11e11f8c7adece2`.

## Main findings
- 426 runs (415 seven-day; 11 independent 24-hour), 24 coarse scenario combinations and 10 minute-step follow-up combinations. The smoke transfer matches the v0.5 kernel. Conservation and forecast integral errors are below 4e-13.
- Baseline minute step: idle 13 survivors at day 1 and zero at day 7; balanced, balanced_fixed and balanced_high preserve all 18 at day 7. balanced_emergency preserves 18 at day 1 but zero at day 7, despite unused resources.
- At coarse resolution, all tested policies fail by day 7 in 19 of 24 scenario combinations; all nine active policies preserve the entire group at day 1 across that grid. Minute-step follow-up: in four moderate high-supply scenarios all five active policies preserve 18; in four high-supply scenarios with +12 temperature shift all five fail.
- Task timing is material: 5-minute vs 1-minute fixed policy yields 158 vs 178 trips and day-7 summed health about 889 vs 1281. A 15-minute issue cadence with timed actions versus instantaneous negative control gives 0 vs 18 survivors. Discrete event order and overlapping task/consumption timing require further validation.
- Duplicate deprivation damage reduces balanced survival from 18 to 13, supporting a single physiology owner. Environment effects should not independently reapply the same resource deprivation injury.
- No global dominance proved. Coarse time-step results and synthetic scenario constants are not production balance decisions.

Do not adopt numerical coefficients, new mechanics, model versions or outcome thresholds from this archive without explicit approval. See complete JSON for individual traces, parameters and controls.
