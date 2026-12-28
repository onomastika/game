'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u4/index.html','utf8');
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1],core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false}),fakeImages:{rest76:{name:'rest'},micro77:{name:'micro'}}};
vm.createContext(env);vm.runInContext(core,env);
const code=`
Ao();En();Er();Pn();
Re=fakeImages;Fs=new Set;gi=[];qn=[];Bt={stone:true,people:true};Rt=2;Mt=1;yt=1;Do=1;ui=true;
for(const {slot,id} of He){const a=fr.find(p=>p.id===nh[id]);gs.set(slot,{a,phase:2,angle:Math.PI/2,x:null,moving:false});Ar[a.bank]={name:a.bank}}
function setup(sign){
 const p=worldGeometry.passages.find(p=>p.sign===sign);
 Se={site:sign<0?'left':'right'}; Cr();restFrames.length=restRoutine.length=microState.length=0;
 Kt=yo(He.map(h=>h.id),true,[{x:p.edge-sign*1.5,y:p.centre},...Array.from({length:4},(_,i)=>({x:65+i,y:3.65}))],0,1,false,0,true,true,true);
 Kt.setAuto(false);cl(true);return {p,w:Kt,adapter:possessionBridge().adapter}
}
globalThis.test={setup,He,gs,cl,Ve,gi,Ei,passageSupport,stationStep};})();`;
vm.runInContext(engine.replace('ml();})();',code),env);
const {setup,He,gs,cl,Ve,gi,Ei,passageSupport,stationStep}=env.test;
const {id,slot}=He[0];
for(const sign of [-1,1]){
 const {p,w,adapter}=setup(sign),loc=()=>w.locate(0);
 let time=performance.now(),steps=0;
 const command=(type,forward=0)=>({type,actorId:id,sessionId:'walk',forward,turn:0});
 function stop(){
  const before={...loc()};assert.ok(adapter.dispatch(command('release')));assert.deepEqual({...loc()},before);
  if(before.supportId!=='nc/platform'){w.setAuto(true);w.advance(3);w.setAuto(false);cl();assert.equal(w.people[0].job,null);assert.deepEqual({...loc()},before)}
 }
 function start(angle){
  gs.get(slot).angle=angle;assert.ok(adapter.dispatch(command('acquire')));time=performance.now();
 }
 function move(n,forward=1){
  for(let i=0;i<n;i++){
   const prev=loc();time+=50;assert.ok(w.possessionDispatch(command('drive',forward),0,time));const result=w.possessionTick(time,true);
   assert.ok(result.changed,JSON.stringify(prev));cl();gs.get(slot).angle=result.heading;
   const next=loc(),a=adapter.getSnapshot().actors[0];
   assert.equal(a.x,next.x);assert.equal(a.z,next.z);assert.equal(gi[slot],next.z*32);assert.equal(Ve[slot][0],Ei(next.x));assert.equal(Ve[slot][1],next.y);
   assert.ok(Math.abs(next.z-prev.z)<.120001);if(next.z>prev.z+.01)steps++;
  }
 }
 const heading=sign<0?Math.PI:0;
 assert.equal(passageSupport(p.edge+sign,1),null);
 start(heading);move(80);assert.ok(loc().supportId.startsWith('nc/stair/'));stop();
 start(heading);const mid={...loc()};w.possessionTick(time+500,true);assert.equal(w.possessionOwner(0),null);assert.deepEqual({...loc()},mid);
 start(heading);w.possessionTick(time+10,false);assert.equal(w.possessionOwner(0),null);assert.deepEqual({...loc()},mid);
 start(heading);move(120);assert.equal(loc().supportId,'nc/hall');assert.equal(loc().z,3.6);stop();
 const remaining=Math.round(Math.abs(p.x-loc().x)/.075);
 start(heading);move(remaining);stop();assert.equal(steps,30);
 for(const dir of [-1,1]){
  start(dir*Math.PI/2);move(230);assert.ok(loc().supportId.startsWith('nc/corridor/'));stop();
  assert.equal(passageSupport(p.x+sign*p.half,loc().y),null);
  start(dir*Math.PI/2);move(230,-1);stop();
 }
 start(heading);move(remaining+200,-1);stop();assert.equal(loc().supportId,'nc/platform');assert.equal(loc().z,0);assert.ok(Math.abs(loc().x-(p.edge-sign*1.5))<1e-6);
 console.log('PASS',sign,steps,'risers, landing, hall, both corridor arms, parked AI, resume and return, matching iso and perspective coordinates');
}
