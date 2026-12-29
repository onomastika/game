/* B5: reproducible three-way merge of the approved Edge and U7 candidates.
   Source hashes pinned by B4. Run with Node 24 --expose-internals.
   Writes only a NEW file, never the game in place. */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
assert.equal(acorn.version,'8.19.0');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const gitBlob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const hashes={
 base:'86c11976f7eb422dcc2edcf4851888c639a921b3417f7affb81b6cdc28c574f1',
 edge:'cc0ef2cfa9bec355040c4584d224fa4d6fd9aa0d9e64123f3c1acc32134a197d',
 u7:'1d841dcdd36a5f9d58735ee94bdb2bcd18f9ad6d031a7c14455d2e381cfb1d38'
};
// SHA from A1/B4; explicit check of entire Edge HTML, U7 core and the engine.
const edgeBlob='39505bdcb03bbd49ebb433bfc4ec5fcdf64ec4e8';
const coreSha='e68d831043472ca52069bb4355c833281422e2284bb512ed6f3e53c18a3e5ffe';
const added=new Set(['edgeOuterStairWall','edgeStairCheek','edgeWallY','edgeV1Partitions',
  'edgeV1WallsNear','vestibule2WallBand','vestibule2WallsNear']);
const conflicts=new Set(['H','R','vestibuleCornerWalls']);
const one=(s,from,to)=>{
 assert.equal(s.split(from).length,2,'Anchor is not unique: '+from.slice(0,100));
 return s.replace(from,()=>to);
};
function read(path,key){
 const html=fs.readFileSync(path,'utf8');
 if(key==='edge')assert.equal(gitBlob(html),edgeBlob);
 const m=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/);
 assert(m);const engine=m[1];assert.equal(sha(engine),hashes[key],key+' engine mismatch');
 const root=acorn.parse(engine,{ecmaVersion:'latest'});
 const found=root.body[1].expression.callee.body.body.filter(n=>n.type==='FunctionDeclaration'&&n.id.name==='en');
 assert.equal(found.length,1);
 const en=found[0],p=en.body.body;let cursor=en.body.start+1;
 const statements=p.map(n=>{
   let part={type:n.type,name:n.type==='FunctionDeclaration'?n.id.name:null,
     gap:engine.slice(cursor,n.start),code:engine.slice(n.start,n.end)};
   cursor=n.end;return part;
 });
 return {html,engine,en,head:engine.slice(en.start,en.body.start+1),
  tail:engine.slice(cursor,en.end),statements,
  before:engine.slice(0,en.start),after:engine.slice(en.end)};
}
// Resolve only 3 verified overlapping direct declarations, starting from Edge art.
function reconcile(name,edge,u7){
 const x=(a,b)=>{edge=one(edge,a,b)};
 if(name==='H'){
  x('let Q=Z*32,st=$*2624,nt=($<0?-94.48-K:94.48)*32;',
    'const passage=worldGeometry.passages[$<0?0:1],flight=passage.stair,topX=Ei(passage.top),floorPx=passage.z*32;\n let Q=Ei(passage.x),st=Ei(passage.edge),nt=$<0?topX-K*32:topX;');
  x('Math.min(st,$*94.48*32)','Math.min(st,topX)');
  x('F(_,0,12.48*32,10,-37','F(_,0,flight.run*32,Zt.depth,-37');
  // Use U7's full shared corridor footprint; retain Edge view-only wall/occlusion logic.
  x('F(Q-Ri.width*16,-16,Ri.width*32,29,115.2,','F(Q-passage.half*32,passage.lo,passage.half*64,passage.hallMax-passage.lo,floorPx,');
  // Preserve Edge's deliberate 3-m visual cutaway strip, independent of physics.
  x('F(nt,-3,K*32,$<0&&Rt!==0?13:16,115.2,','F(nt,passage.hallMin,K*32,passage.hallMax-passage.hallMin-($<0&&Rt!==0?3:0),floorPx,');
  x('X(st,2.5,$,5,15,12.48,2.4,0)','X(st,flight.startY,$,flight.width,flight.count,flight.run,flight.landing,0)');
  x('G(st,_,$,15,12.48,2.4,0)','G(st,_,$,flight.count,flight.run,flight.landing,0)');
  x('[2.62,5+$*1.12,5+$*1.29,7.38]','[flight.startY+flight.railInset,5+$*1.12,5+$*1.29,flight.startY+flight.width-flight.railInset]');
  x('di(15,12.48,2.4)','di(flight.count,flight.run,flight.landing)');
  assert(edge.includes('edgeV1Partitions(nt,nt+K*32,false)')&&edge.includes('vestibule2WallBand(Q,1,-3,9)'));
 }else if(name==='R'){
  x('let Q=Z*32;if(S(Q,19.5,we*32,6.5))','const arm=worldGeometry.passages[$<0?0:1],Q=Ei(arm.x);if(S(Q,19.5,we*32,6.5))');
  x('F(Q-75.2,Rt===2?9:13,150.4,Rt===2?17:13,115.2,',
    'const start=Rt===2?arm.hallMax-4:arm.hallMax;F(Q-arm.half*32,start,arm.half*64,arm.hi-start,arm.z*32,');
  assert(edge.includes('vestibule2WallBand(Q,-1,9,22)'));
 }else if(name==='vestibuleCornerWalls'){
  x('let len=hall[1]*32,left=(-94.48-hall[1])*32;',
    'const passage=worldGeometry.passages[0];let len=hall[1]*32,left=Ei(passage.top)-len;');
  x('const floor=115.2,top=184,','const floor=passage.z*32,top=184,');
  assert(!edge.includes('slabOverlap')&&edge.includes('m(0,-(floor+12)*e,len,12*e'));
 }else throw Error('Unresolved overlapping change: '+name);
 assert(edge!==u7);
 return edge;
}
function merge(base,edge,u7){
 assert.equal(base.before,edge.before,'Edge changes outside en: prefix');
 assert.equal(base.after,edge.after,'Edge changes outside en: suffix');
 assert.equal(base.head,edge.head);assert.equal(base.head,u7.head);
 assert.equal(base.tail,edge.tail);assert.equal(base.tail,u7.tail);
 const common=edge.statements.filter(n=>!added.has(n.name));
 assert.equal(common.length,73);assert.equal(base.statements.length,73);assert.equal(u7.statements.length,73);
 const selected=[],resolved=[],parts=[];let i=0;
 for(const e of edge.statements){
   if(added.has(e.name)){
     selected.push({name:e.name,choice:'edge-added'});parts.push(e.gap+e.code);continue;
   }
   const b=base.statements[i],u=u7.statements[i];
   assert.equal(e.name,b.name);assert.equal(u.name,b.name);
   assert.equal(e.type,b.type);assert(u.type===b.type||(i===61&&b.type==='ExpressionStatement'&&u.type==='BlockStatement'));
   let code=e.code,choice='same';
   if(e.code===b.code&&u.code!==b.code){code=u.code;choice='u7'}
   else if(e.code!==b.code&&u.code===b.code)choice='edge';
   else if(e.code!==u.code){assert(conflicts.has(e.name));code=reconcile(e.name,e.code,u.code);resolved.push(e.name);choice='manual-edge-art-plus-u7-data'}
   else if(e.code!==b.code)choice='same-change';
   // Edge contains comments and the 7 inserted helpers immediately before H.
   let gap=e.gap;
   if(e.gap===b.gap)gap=u.gap;
   else assert(u.gap===b.gap||u.gap===e.gap,'Overlapping trivia');
   parts.push(gap+code);selected.push({ordinal:i,name:e.name||e.type,choice});i++;
 }
 assert.deepEqual([...new Set(resolved)].sort(),[...conflicts].sort());
 assert.equal(selected.filter(x=>x.choice==='edge-added').length,7);
 const mergedEn=edge.head+parts.join('')+edge.tail;
 acorn.parse(mergedEn,{ecmaVersion:'latest'});
 const engine=u7.before+mergedEn+u7.after;
 acorn.parse(engine,{ecmaVersion:'latest'});
 // Preserve the entire Edge shell incl. manifest, icons and registration.
 const u7Addon=u7.html.match(/(<style>\n\.mp-possession-overlay[\s\S]*?<\/style><script id="possession-p11-core">)([\s\S]*?)(<\/script>)(?=<script type="text\/plain" id="metroEngine">)/);
 assert(u7Addon);assert.equal(sha(u7Addon[2]),coreSha);
 const anchor='<script type="text/plain" id="metroEngine">';
 let html=one(edge.html,anchor+edge.engine+'</script>',u7Addon[0]+anchor+engine+'</script>');
 html=one(html,'Integration 0.9.6 · L7.7c · Edge 1.6 · FX 0.7','Integration 0.9.6 · L7.7c · Edge 1.6 + U7 (B5)');
 const images=s=>[...s.matchAll(/data:image\/[\w.+-]+;base64,[\w+/=]+/g)].map(x=>sha(x[0]));
 assert.equal(images(edge.html).length,29);assert.deepEqual(images(html),images(edge.html));assert.deepEqual(images(html),images(u7.html));
 return {html,engine,mergedEn,selected};
}
if(require.main===module){
 assert.equal(process.argv.length,6,'Pass L77c.html Edge_v1.6.html U7.html output.html');
 const [base,edge,u7]=['base','edge','u7'].map((key,i)=>read(process.argv[i+2],key));
 const r=merge(base,edge,u7);
 fs.writeFileSync(process.argv[5],r.html,{flag:'wx'});
 console.log(JSON.stringify({bytes:Buffer.byteLength(r.html),sha256:sha(r.html),gitBlob:gitBlob(r.html),
  engineSha256:sha(r.engine),rendererSha256:sha(r.mergedEn),resources:29,
  reconciled:[...conflicts],decisions:r.selected},null,2));
}
module.exports={read,merge};
