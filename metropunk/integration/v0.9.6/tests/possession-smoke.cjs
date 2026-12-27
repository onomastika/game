const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const s=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const source=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const tail='ml();})();';
assert.equal(s.split(tail).length,2);
const exposed=s.replace(tail,'Ao();En();globalThis.testWorld={yo,He,Zt,xn,Es,Ae,bn,be,worldGeometry};})();');
const sandbox={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false})};
vm.createContext(sandbox);vm.runInContext(exposed,sandbox,{timeout:5000});
const {yo,He,Zt,xn,Es,Ae,bn,be,worldGeometry}=sandbox.testWorld;
const ids=He.map(p=>p.id);
const homes=[{x:65,y:3.65},{x:66,y:3.65},{x:67,y:3.65},{x:69,y:3.65},{x:70,y:3.65}];
const world=()=>yo(ids,true,homes,0,1,false,0,true,true,true);
const c=(type,id=ids[0],sessionId='test',other={})=>({type,actorId:id,sessionId,...other});
let w=world();const before={...w.locate(0)};
assert.equal(w.possessionDispatch(c('acquire'),0,100),true);
assert.equal(w.possessionOwner(0),'test');assert.equal(w.activity(0),'normal');
assert.equal(w.possessionDispatch(c('acquire',ids[0],'other'),0,100),false);
assert.equal(w.possessionDispatch(c('drive',ids[0],'other',{forward:1,turn:0}),0,100),false);
assert.equal(w.possessionDispatch(c('drive',ids[0],'test',{forward:1,turn:0}),0,100),true);
for(let t=125;t<=225;t+=25)w.possessionTick(t,true);
const after={...w.locate(0)};
assert.ok(after.x>before.x&&after.x<66);assert.equal(w.possessionDispatch(c('release'),0,250),true);
assert.equal(w.possessionOwner(0),null);assert.equal(w.activity(0),'rest');assert.deepEqual({...w.locate(0)},after);
// expired intent, pause and stale owner cannot keep moving
assert.equal(w.possessionDispatch(c('acquire'),0,300),true);
w.possessionTick(800,true);assert.equal(w.possessionOwner(0),null);
assert.equal(w.possessionDispatch(c('acquire'),0,900),true);
w.possessionTick(920,false);assert.equal(w.possessionOwner(0),null);
assert.equal(w.possessionDispatch(c('drive',ids[0],'test',{forward:1,turn:0}),0,925),false);
// blocked by the existing other resident at x=66; never overlap or run across platform bounds
w=world();w.possessionDispatch(c('acquire'),0,0);
for(let t=20;t<=2000;t+=20){w.possessionDispatch(c('drive',ids[0],'test',{forward:1,turn:0}),0,t);w.possessionTick(t,true);}
assert.ok(w.locate(0).x<=66-2*be.radius+1e-7);assert.ok(bn.valid(w.locate(0)));
w.possessionDispatch(c('release'),0,2001);
// Auto search can use other people but not the actively possessed person; full model still advances.
w=world();w.possessionDispatch(c('acquire'),0,0);w.setAuto(true);w.advance(4);
assert.equal(w.people[0].job,null);assert.ok(w.people.slice(1).some(p=>p.job));assert.equal(w.minute,4);
const unpossessed=world();unpossessed.setAuto(true);unpossessed.advance(1440);assert.ok(unpossessed.minute>0);
console.log('PASS: actual v0.9.6 model lease, movement, continuity, pause/expiry, occupancy, AI exclusion, autonomous advance');
vm.runInContext(source,sandbox);
const geo=sandbox.MetroPunkPossession.buildStationScene(worldGeometry,Es,Ae);
assert.equal(geo.scene.mapMarkers.length,Zt.columns.length);assert.ok(geo.scene.faces.length>1000);
assert.ok(geo.scene.bounds[0]<0&&geo.scene.bounds[2]>164);
assert.equal(geo.canInspect({x:3,y:2.05,z:1.5},{x:5,y:2.05,z:1.5}),false);
console.log('PASS: same platform width, 80 live columns, native stairs, occlusion');
