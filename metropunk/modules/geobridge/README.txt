GeoBridge G9.1 — Windows 10/11
1. Extract the entire archive to a new folder.
2. If G8 already downloaded portable Python, copy its runtime folder into the new folder (optional).
3. Copy a full OSM, Google Maps or Yandex Maps link and double-click Start_GeoBridge.cmd.
4. Select a game period. Wait until the map loading screen disappears after the first rendered frame.
   If loading takes more than 30 seconds, wait or use the restart button. No automatic reload.
   If an error occurs, open the browser console (F12) and report the GeoBridge startup error.

No administrator or system Python needed. First launch without runtime downloads portable Python from python.org and verifies its executable signature. No paid APIs.
OSM geometry only; Google/Yandex links supply coordinates. Default area 600 x 600 m. Short URLs must be expanded. Local fallback requires matching bbox.
Output: output/map-.../MetroPunk.html. Imported layer enabled by default. Existing station and malls remain. Registration and overlaps are experimental.
Data © OpenStreetMap contributors, ODbL.

G9.1 fixes: remove unsafe insertion of attribution into the embedded game JavaScript; keep the period overlay until the first render completes; guard against double launch; show timeout and startup errors; redraw after canvas size change or GeoBridge toggle. Retain dirty-frame optimization.
Tests: python -m unittest -v test_links test_g8 (Python and Node.js required only for developer tests). Optional external OSM fixtures: set GEOBRIDGE_FIXTURES to their folder. See test-results.txt.
Windows/Edge first-open visual acceptance remains pending; local Chromium binary unavailable in the test environment.
