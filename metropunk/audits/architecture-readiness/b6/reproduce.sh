#!/usr/bin/env bash
set -euo pipefail
repo="$(git rev-parse --show-toplevel)"
here="$repo/metropunk/audits/architecture-readiness/b6"
l75="$(cd "$1" && pwd)"
work="$2"; mkdir -p "$work"; work="$(cd "$work" && pwd)"
p="$work/original"; r="$work/results"
mkdir -p "$p" "$r" "$work/l77_run" "$work/l75" "$work/pwa"
for f in crowd poses special; do cp "$l75/$f.png" "$work/l75/"; done
(cd "$work/l75"; sha256sum -c <<'HASHES'
d3fe46db24acd18863931238823e67182d24389d2b8952e97af4bcf724b7e90f  crowd.png
63b36aa4d13afab3e506cd0bb2030d087963f66a6e128b2fc581e295a0a73d7d  poses.png
d0602cc5276120b91ab8c468c41967e3740cc28ab21aa33e1cc30f5df9ab238c  special.png
HASHES
)
cd "$repo"
game=metropunk/integration/v0.9.6
edge="$work/edge.html"; u7="$work/u7.html"; candidate="$work/candidate.html"; b5="$work/b5.html"
git show dcf542c86e4072c85323fb3b0ff92666146cd9d9:"$game/index.html" > "$edge"
git show ff183e7dcecf1800c20d3e3682632973c5143b03:"$game/index.html" > "$b5"
git show 9445356a57bfc222d32de9d917b687e13235528f:"$game/index.html" > "$u7"
cp "$game/index.html" "$candidate"
test "$(git hash-object "$candidate")" = 0ec07c12a3864327854b2bbbed3d6065126f1d3d
for f in sw.js manifest.webmanifest icon-192.png icon-512.png apple-touch-icon.png; do cp "$game/$f" "$work/pwa/"; done
while IFS= read -r f; do
 mkdir -p "$p/$(dirname "$f")"
 git show 9445356a57bfc222d32de9d917b687e13235528f:"metropunk/audits/$f" > "$p/$f"
done <<'PROBES'
l7.7b/model-actions77b.js
l7.7b/probe-model77b.cjs
l7.7c/actions77c-isolated.js
l7.7c/actions77c-rest.js
l7.7c/actions77c.js
l7.7c/micro77-atlas.json
l7.7c/probe77c-isolated.cjs
l7.7c/probe77c-rest.cjs
l7.7c/probe77c.cjs
unified-world/u2/probe.cjs
unified-world/u2/test-equivalence.cjs
unified-world/u3/canvas-probe.cjs
unified-world/u3/probe.cjs
unified-world/u4/probe.cjs
unified-world/u5/probe.cjs
unified-world/u6/probe.cjs
unified-world/u7/probe.cjs
PROBES
run(){ local name="$1"; shift; local start=$(date +%s); local status=0; timeout 150 "$@" > "$r/$name.log" 2>&1 || status=$?; echo "$name $status $(($(date +%s)-start))s" | tee -a "$r/status.txt"; if [[ "$status" != 0 ]];then tail -c 800 "$r/$name.log"; echo;fi; }
: > "$r/status.txt"
run u2-geometry node "$p/unified-world/u2/probe.cjs" "$candidate"
run u2-equivalence-edge node "$p/unified-world/u2/test-equivalence.cjs" "$edge" "$candidate"
run u2-equivalence-u7 node "$p/unified-world/u2/test-equivalence.cjs" "$u7" "$candidate"
run u3-model node "$p/unified-world/u3/probe.cjs" "$candidate"
run u3-canvas node "$p/unified-world/u3/canvas-probe.cjs" "$candidate"
run u4-routes node "$p/unified-world/u4/probe.cjs" "$candidate"
run u5-render node "$p/unified-world/u5/probe.cjs" "$candidate"
run u6-trains node "$p/unified-world/u6/probe.cjs" "$candidate"
run u7-lifecycle node "$p/unified-world/u7/probe.cjs" "$candidate"
cd "$work/l77_run"
run l77c-atlas-animation node "$p/l7.7c/probe77c.cjs" "$candidate"
run l77c-isolated node "$p/l7.7c/probe77c-isolated.cjs" "$candidate"
run l77c-rest node "$p/l7.7c/probe77c-rest.cjs" "$candidate"
run l77b-model-edge node "$p/l7.7b/probe-model77b.cjs" "$edge"
run l77b-model-candidate node "$p/l7.7b/probe-model77b.cjs" "$candidate"

test "$(awk '$2==0{n++}END{print n+0}' "$r/status.txt")" = 14
cmp "$r/l77b-model-edge.log" "$r/l77b-model-candidate.log"
for name in edge b5; do
 f="$work/$name.html"
 if node "$here/render_matrix.cjs" "$f" "$work/render-$name-original" > "$r/$name-transition.log" 2>&1; then
   echo "Expected sparse-cache defect did not reproduce"; exit 1
 fi
 grep -F 'cache=[false,false,false,true]' "$r/$name-transition.log"
 node "$here/render_matrix.cjs" "$f" "$work/render-$name-mask" --baseline-mask-sparse > "$r/$name-render-mask.json"
done
node "$here/render_matrix.cjs" "$candidate" "$work/render-fixed" > "$r/fixed-render.json"
node "$here/pwa_probe.cjs" "$candidate" "$work/pwa" > "$r/pwa.json"
node - "$r/fixed-render.json" "$r/b5-render-mask.json" <<'JS'
const fs=require('node:fs'),assert=require('node:assert/strict');
const [a,b]=process.argv.slice(2).map(x=>JSON.parse(fs.readFileSync(x)));
assert.equal(a.length,28);assert.deepEqual(a,b);console.log('28/28 identical B5 masked and B6 images');
JS
echo "Results: $r"
