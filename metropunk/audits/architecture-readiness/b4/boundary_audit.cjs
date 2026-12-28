/* MetroPunk B4: pinned AST inventory + isolated source-slice probes.
   Run with Node 24 --expose-internals (bundled Acorn 8.19.0).
   No installation, no browser, no full game execution or writes. */
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const walk = require('internal/deps/acorn/acorn-walk/dist/walk');
const sha = s => createHash('sha256').update(s).digest('hex');
const bases = {
  ancestor: '86c11976f7eb422dcc2edcf4851888c639a921b3417f7affb81b6cdc28c574f1',
  edge: 'cc0ef2cfa9bec355040c4584d224fa4d6fd9aa0d9e64123f3c1acc32134a197d',
  u7: '1d841dcdd36a5f9d58735ee94bdb2bcd18f9ad6d031a7c14455d2e381cfb1d38'
};
const selected = new Set(('ni si hh Ei ks Th Ys di Ye Fn Ms ua fa oa $s Xr An Mn Fi ha Tr Cr ln Sr Er en tn Wo nl vl zo _t he Jn Ni tr pickResident restVisual restOpaque restOccluded paintPose paintMicro microUpdate activeRest poseH restRenderX cl pl Ho yo Qr Vo ml Go stationPassages passageSupport stationStep unifiedGeometry worldProject worldBounds stationTrain visibleTrains lr lo En primaryStair trainDoorOffset restGeometry MICRO_ART En/Ei Vo/Fi lo/bn possessionBridge possessionModelStep closePossession openPossession installPossessionUI residentMicroCell residentDirection residentStandingEye residentRestFrame residentFrame residentPose residentLook').split(' '));
function load(path, label) {
  const html = fs.readFileSync(path, 'utf8');
  const match = html.match(/<script\b[^>]*\bid="metroEngine"[^>]*>([\s\S]*?)<\/script>/);
  assert(match, 'missing metroEngine');
  assert.equal(sha(match[1]), bases[label], 'Unexpected metroEngine: '+label);
  let j=0;
  const source = match[1].replace(/data:image\/[\w.+-]+;base64,[\w+/=]+/g,
    ()=>'@@METROPUNK_B3_IMAGE_'+String(++j).padStart(2,'0')+'@@');
  assert.equal(j,29);
  const ast = acorn.parse(source,{ecmaVersion:'latest'});
  const outer = ast.body[1].expression.callee.body.body;
  assert(Array.isArray(outer));
  const map = new Map();
  function add(name,node,kind) {
    assert(!map.has(name), 'duplicate '+name);
    map.set(name,{node,kind,raw:source.slice(node.start,node.end)});
  }
  for (const n of outer) {
    if(n.type==='FunctionDeclaration') add(n.id.name,n,'function');
    if(n.type==='VariableDeclaration') for(const d of n.declarations)
      if(d.id.type==='Identifier' && d.init) add(d.id.name,d,'initializer');
  }
  for(const [module,name] of [['En','Ei'],['Vo','Fi'],['lo','bn']]){
    const hits=[];
    const initializer=map.get(module).node.init.arguments[0];
    walk.simple(initializer.body,{AssignmentExpression(n){
      if(n.left.type==='Identifier'&&n.left.name===name)hits.push(n);
    }});
    assert.equal(hits.length,1,module+'/'+name);
    add(module+'/'+name,hits[0],'initializer-assignment');
  }
  const coreMatch=html.match(/<script\b[^>]*\bid="possession-p11-core"[^>]*>([\s\S]*?)<\/script>/);
  let core=null;
  if(label==='u7'){
    assert(coreMatch);const body=coreMatch[1];const hash=sha(body);
    assert.equal(hash,'e68d831043472ca52069bb4355c833281422e2284bb512ed6f3e53c18a3e5ffe');
    const tree=acorn.parse(body,{ecmaVersion:'latest'}),functions=[];
    walk.full(tree,n=>{if(n.type==='FunctionDeclaration')functions.push({name:n.id.name,
      offset:n.start,length:n.end-n.start,fingerprint:sha(body.slice(n.start,n.end)).slice(0,16)})});
    core={sha256:hash,bytes:Buffer.byteLength(body),functions:functions.sort((a,b)=>a.offset-b.offset)};
  }else assert(!coreMatch);
  const draw = map.get('en').node;
  const nested = new Map();
  walk.full(draw,n=>{
    if(n!==draw && n.type==='FunctionDeclaration') {
      const list = nested.get(n.id.name)||[];
      list.push({node:n,kind:'nested-function',raw:source.slice(n.start,n.end)});
      nested.set(n.id.name,list);
    }
  });
  // Only unique named declarations inside en; ambiguous local names are not mapped.
  let ambiguous=[];
  for(const [name,list] of nested) {
    if(list.length===1) map.set('en/'+name,list[0]);
    else ambiguous.push(name);
  }
  const imageHashes=[...match[1].matchAll(/data:image\/[\w.+-]+;base64,[\w+/=]+/g)].map(x=>sha(x[0]));
  return {label,source,map,imageHashes,ambiguous,core};
}
function span(v) {
  if(!v)return null;
  return {offset:v.node.start,length:v.node.end-v.node.start,
          fingerprint:sha(v.raw).slice(0,16)};
}
function classification(a,e,u){
  const eq=(x,y)=>x?.raw===y?.raw;
  if(eq(a,e)&&eq(a,u))return 'unchanged';
  if(eq(e,u))return 'same-change';
  if(eq(a,e))return u?'u7-only':'u7-removed';
  if(eq(a,u))return e?'edge-only':'edge-removed';
  return 'both-different';
}
function extractProbe(v) {
  // Exact source slices, not a transcription. Verify hash before extracting.
  // U7's physical platform constructor differs, but the same probe is used.
  const names='hh si Ye di Th Ys oa $s Fn Ms la ua restRenderX poseH restVisual restOpaque pickResident restOccluded'.split(' ');
  if(v.label==='u7') names.push('unifiedGeometry','worldBounds','stationPassages','passageSupport','stationStep');
  const f=n=>{const a=v.map.get(n);assert(a?.kind==='function',n);return a.raw};
  const init=n=>{const a=v.map.get(n);assert(a?.kind==='initializer',n);return a.raw};
  const prelude=[
    'var aa,Vs,Ae,Ee,qe,ke,we,Ln,Es,Xi,vi,Zt,xn,be,kt,gn,worldGeometry,bn;',
    ...names.map(f),
    'var '+init('Nt')+';',
    ...(v.label==='u7'?['const '+init('primaryStair')+';','const '+init('trainDoorOffset')+';']:[]),
    'var '+init('ks')+';',
    'var '+init('fa')+';',
    'var '+init('ni')+';',
    'const '+init('restGeometry')+';',
    'ks();fa();ni();'
  ].join('\n');
  // No access to Node require, process, DOM, RAF or Phaser in the context.
  const u7Extra=v.label==='u7'?`
    bn=si();
    cases.u7Only=worldGeometry.passages.map(p=>{
      const x=p.edge+p.sign*.1,y=p.stairMid,from=passageSupport(x,y),
        next=stationStep(from,x+p.sign*.05,y);
      return {sign:p.sign,edge:p.edge,stairCentre:p.stairMid,stepCount:p.steps.length,
        first:from,next,top:passageSupport(p.top+p.sign*.4,y),
        hall:passageSupport(p.x,y),outside:passageSupport(x,-100)};
    });
  `:'';
  const evaluate=`
(() => {
  const cases={};
  const box={left:1,right:3,top:1,bottom:3};
  cases.intersection=[
    hh({x:0,y:2},{x:4,y:2},box),hh({x:0,y:0},{x:0,y:4},box),
    hh({x:2,y:2},{x:2,y:2},box),hh({x:0,y:1},{x:1,y:1},box)
  ];
  const walk=si(),start={x:3,y:2.05},goal={x:5,y:2.05};
  const route=walk.route(start,goal);
  const walker=walk.walker(start),accepted=walker.go(goal);
  const walked=[walker.advance(.1),walker.advance(.1),walker.advance(10)];
  cases.platform={width:Zt.width,depth:Zt.depth,columns:Zt.columns.length,benches:xn.length,
    valid:[walk.valid(start),walk.valid({x:4,y:2.05}),walk.valid({x:0,y:5})],
    direct:walk.clear(start,goal),route,accepted,walked,
    allSegmentsClear:route.every((p,i)=>walk.clear(i?route[i-1]:start,p)),
    blockedEnd:walk.route(start,{x:4,y:2.05})};
  cases.previewPaths=Array.from({length:8},(_,i)=>{
    const p=Th(i+1);
    return {id:p.id,points:p.points.length,length:p.length,
      samples:[0,.25,.5,.75,1].map(q=>Ys(p,p.length*q))};
  });
  cases.track=[-1042,-900,-400,-162,0,162,400,900,1042].map(Ye);
  cases.cars=[-20,0,20].map(p=>[...Array.from({length:8},(_,i)=>oa(i,p)),$s(p)]);
  cases.projections=[0,1,2].flatMap(idx=>[-1,1].flatMap(dir=>[false,true].map(soft=>({
    basis:Fn(idx,dir,soft),pan:ua({idx,dir,cx:10,cz:45,tier:2,zoom:.75},20,-10,1094),
    clamp:ua({idx,dir,cx:10,cz:45,tier:1,zoom:.75},1e6,-1e6,1094)
  }))));
  cases.rest=Array.from({length:12},(_,k)=>[-1,1].map(sign=>{
    const p=restVisual(k,100,50,sign);
    // An opaque point is taken from the real mask, not guessed from a bounding box.
    const {b:[l,t,r,b]}=restGeometry[k];
    let opaque=null;
    for(let y=t;y<b&&!opaque;y++)for(let x=l;x<r;x++){
      const X=p.X+(x+.5-p.ax)/(2*sign),Y=p.Y+(y+.5-p.ay)/2;
      if(restOpaque(p,X,Y)){opaque=[X,Y];break}
    }
    const picked=opaque&&pickResident([[p.cx,p.bottom,p.bottom-p.top,k,14,p]],...opaque,1);
    return {k,sign,physicalOffset:restRenderX(100,k),height:poseH(k,56),
      bounds:[p.left,p.top,p.right,p.bottom],hasOpaque:!!opaque,picked,
      outside:restOpaque(p,p.left-10,p.top-10),
      occluded:restOccluded([p],p.cx,p.bottom,2,20,1,()=>true)};
  })).flat();
  ${u7Extra}
  return JSON.stringify(cases);
})()`;
  // atob is the only host helper, needed by the original decoded rest masks.
  const result=JSON.parse(vm.runInNewContext(prelude+'\n'+evaluate,{atob},
     {timeout:10000,contextCodeGeneration:{strings:false,wasm:false}}));
  assert.deepEqual(result.intersection,[true,false,true,true]);
  const p=result.platform;
  assert.deepEqual(p.valid,[true,false,false]);assert.equal(p.direct,false);
  assert(p.route.length>1 && p.allSegmentsClear && p.accepted);
  assert.deepEqual(p.walked.at(-1),{x:5,y:2.05});assert.equal(p.blockedEnd,null);
  assert.equal(p.columns,80);assert.equal(p.width,164);assert.equal(p.depth,10);
  for(const path of result.previewPaths){
    assert(path.points>10&&path.length>0&&path.samples.every(x=>[x.x,x.y,x.z].every(Number.isFinite)));
    assert(Math.abs(path.samples[0].z)<1e-9);
    assert(Math.abs(path.samples.at(-1).z-6.48)<1e-9);
  }
  assert(result.track[0].every(x=>x===0)&&result.track.at(-1).every(x=>x===0));
  assert.equal(result.cars[1][0].w,643.84);
  assert.equal(result.cars[1][1].w,612.48);
  for(const v of result.projections){assert.equal(v.clamp.cx,-140);assert.equal(v.clamp.cz,-500);}
  assert(result.rest.every(x=>x.hasOpaque&&x.picked===x.k&&!x.outside));
  const u7Only=result.u7Only||null;
  delete result.u7Only;
  if(u7Only){
    assert.equal(u7Only.length,2);
    assert(u7Only.every(p=>p.stepCount>0&&p.first&&p.next&&p.top&&p.hall&&p.outside===null));
  }
  return {u7Only,functions:names,init:['Nt','ks','fa','ni','restGeometry',...(v.label==='u7'?['primaryStair','trainDoorOffset']:[])],
          results:result,sha256:sha(JSON.stringify(result))};
}
function main(){
  assert.equal(process.argv.length,5, 'Pass L77c.html Edge_v1.6.html U7.html');
  assert.equal(acorn.version,'8.19.0','Unverified parser version');
  const all=Object.keys(bases).map((k,i)=>load(process.argv[i+2],k));
  const [a,e,u]=all;
  assert.deepEqual(a.imageHashes,e.imageHashes);assert.deepEqual(a.imageHashes,u.imageHashes);
  const names=[...new Set(all.flatMap(v=>[...v.map.keys()]))].sort();
  const rows=[],counts={};
  for(const n of names){
    const x=all.map(v=>v.map.get(n)),status=classification(...x);
    counts[status]=(counts[status]||0)+1;
    if(status!=='unchanged'||selected.has(n))
      rows.push({symbol:n,kind:x.find(Boolean).kind,status,
          ancestor:span(x[0]),edge:span(x[1]),u7:span(x[2])});
  }
  const probes=all.map(extractProbe);
  // Deep equality of every isolated output, including actual detour route and masks.
  assert.deepEqual(probes[0].results,probes[1].results);
  assert.deepEqual(probes[0].results,probes[2].results);
  console.log(JSON.stringify({format:'metropunk-b4-static-v1',parser:{node:process.version,acorn:acorn.version},
    sourceEngineSha256:bases,normalization:'Same 29 B3 image placeholders; offsets and lengths are UTF-16 code units within normalized engine, not HTML bytes. Fingerprint = first 16 SHA-256 hex digits of span.',
    identicalImageUris:29,u7Core:u.core,counts,ambiguousNestedNames:all.map(v=>({version:v.label,names:v.ambiguous})),
    changedAndSelected:rows,probe:{status:'PASS',sourceFunctions:probes.map((p,i)=>({version:all[i].label,functions:p.functions,init:p.init,resultSha256:p.sha256})),
      equalAcrossAll:true,u7OnlyPassageProbe:probes[2].u7Only,results:probes[1].results}},null,2));
}
main();
