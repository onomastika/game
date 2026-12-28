const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u2/index.html','utf8');
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
function load(shift=false){
  const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false})};
  vm.createContext(env);
  let source=engine;
  if(shift){
    const from='...c,width:c.size,depth:c.size';
    assert.equal(source.split(from).length,2);
    source=source.replace(from,'...c,x:c.x+(i===0?2:0),width:c.size,depth:c.size');
    const seatFrom='...b,height:b.id';assert.equal(source.split(seatFrom).length,2);
    source=source.replace(seatFrom,'...b,x:b.x+(b.id==="bench/central"?2:0),height:b.id');
  }
  vm.runInContext(source.replace('ml();})();','Ao();En();Er();globalThis.testWorld={worldGeometry,Zt,xn,worldProject,worldBounds,bn,Es,Ae,si,He,yo};})();'),env,{timeout:5000});
  vm.runInContext(core,env);
  const a=env.testWorld,g=a.worldGeometry;
  assert.equal(g.platform,a.Zt);assert.equal(g.benches,a.xn);
  assert.equal(g.byId['pillar-0-0'],a.Zt.columns[0]);
  assert.ok(Object.isFrozen(g.byId['pillar-0-0']));
  const p=g.byId['pillar-0-0'],projection=a.worldProject(p);
  const geo=env.MetroPunkPossession.buildStationScene(g,a.Es,a.Ae);
  const marker=geo.scene.mapMarkers.find(m=>m.id===p.id),solid=geo.obstacles[0];
  assert.equal(marker.x,p.x);assert.equal((solid.a+solid.b)/2,p.x);
  assert.equal(solid.h,p.height);
  const blocked=x=>!a.bn.valid({x,y:p.y});
  const obscured=x=>!geo.canInspect({x:x-0.6,y:p.y,z:1.5},{x:x+0.6,y:p.y,z:1.5});
  const bench=g.byId['bench/central'],floor=g.platform.floor;
  assert.equal(geo.obstacles.length,g.platform.columns.length+g.benches.length);
  assert.equal(geo.obstacles.at(-1).h,bench.height);
  return {pillar:{x:p.x,y:p.y,artIndex:p.artIndex},isoX:projection.x,firstPersonX:marker.x,collision:a.worldBounds(p,.25),blocks4:blocked(4),blocks6:blocked(6),occludes4:obscured(4),occludes6:obscured(6),floor:a.worldProject(floor),bench:a.worldProject(bench),benchFirstPersonX:(geo.obstacles.at(-1).a+geo.obstacles.at(-1).b)/2,benchBlocks78:!a.bn.valid({x:78,y:4.3}),benchBlocks80:!a.bn.valid({x:80,y:4.3}),columns:g.platform.columns.length,benches:g.benches.length,faces:geo.scene.faces.length};
}
const original=load(),shifted=load(true);
assert.equal(shifted.pillar.x-original.pillar.x,2);
assert.equal(shifted.isoX-original.isoX,64);
assert.equal(shifted.firstPersonX-original.firstPersonX,2);
assert.equal(shifted.collision.left-original.collision.left,2);
assert.equal(shifted.pillar.artIndex,original.pillar.artIndex);
assert.deepEqual([original.blocks4,original.blocks6,shifted.blocks4,shifted.blocks6],[true,false,false,true]);
assert.deepEqual([original.occludes4,original.occludes6,shifted.occludes4,shifted.occludes6],[true,false,false,true]);
assert.equal(shifted.bench.x-original.bench.x,64);
assert.equal(shifted.benchFirstPersonX-original.benchFirstPersonX,2);
assert.deepEqual([original.benchBlocks78,original.benchBlocks80,shifted.benchBlocks78,shifted.benchBlocks80],[true,false,false,true]);
assert.equal(original.floor.w,5248);assert.equal(original.floor.d,320);assert.equal(original.bench.x,-128);
console.log(JSON.stringify({status:'PASS',original,shifted},null,2));
