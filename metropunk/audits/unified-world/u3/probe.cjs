'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u3/index.html','utf8');
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1],core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false}),fakeImages:{rest76:{name:'rest'},micro77:{name:'micro'}}};
vm.createContext(env);vm.runInContext(core,env);
const code=`
Ao();En();Er();Pn();
Re=fakeImages;Fs=new Set;gi=[];qn=[];Bt={stone:true,people:true};Rt=2;Mt=1;yt=1;Do=1;ui=true;
for(const {slot,id} of He){const a=fr.find(p=>p.id===nh[id]);gs.set(slot,{a,phase:2,angle:Math.PI/2,x:null,moving:false});Ar[a.bank]={name:a.bank}}
function setup(side){
  restFrames.length=restRoutine.length=restHomes.length=microState.length=0;
  Cr();Fs.clear();gi.fill(0);qn.fill(0);
  Se=Jr();if(!Se.select(side))throw Error("site");
  for(let i=0;i<1000&&Se.stage!=="ready";i++)Se.advance(5000);
  if(Se.stage!=="ready")throw Error("collection "+Se.stage);
  Kt=yo(He.map(p=>p.id),true,Se.advance(0).map(p=>({x:p.x/32+82,y:p.y})),0,1,false,0,true,true,true);
  He.forEach(({slot},i)=>{const p=Kt.locate(i);restHomes[slot]={x:Ei(p.x),y:p.y}});
  Kt.setAuto(false);cl(true);return possessionBridge().adapter;
}
globalThis.audit={setup,He,gs,restFrames,restHomes,restRoutine,restGeometry,restRenderX,residentFrame,residentRestFrame,residentPose,residentDirection,residentMicroCell,residentLook,microCell,paintPose,Sr,ln,cl,Cr,worldGeometry,world:()=>Kt,restState:()=>microState,changeLOD:(r,d)=>{Rt=r;Do=d},setPose:(slot,k)=>{restFrames[slot]=k},clearPose:slot=>{restFrames[slot]=-1},clock:()=>possessionSequence,phase:()=>Kt.minute};})();`;
assert.equal(engine.split('ml();})();').length,2);
vm.runInContext(engine.replace('ml();})();',code),env,{timeout:5000});
const a=env.audit,copy=o=>JSON.parse(JSON.stringify(o));
const summary={status:'PASS',restLandmarks:[],camps:{},micro:{},walking:{},look:{}};
const raw={x:60,y:5,z:0,supportId:'nc/platform'};
let adapter=a.setup('left');
const snap=()=>adapter.getSnapshot();
const find=id=>snap().actors.find(p=>p.id===id);
const initial=copy(snap());
assert.equal(initial.actors.length,5);
for(const [k,id] of [[3,"vera"],[9,"lev"],[10,"oleg"],[11,"ira"]]){const p=a.He.find(p=>p.id===id);assert.ok(Math.abs(a.residentRestFrame(k).eyeHeight-a.residentFrame(p.slot,4,{pose:-1}).eyeHeight)<1e-9)}
assert.equal(env.MetroPunkPossession.readActors(snap()).length,5);
for (const p of a.He) {
 const g=a.gs.get(p.slot),r=a.restState()[p.slot],eligible=r?.eligible;if(r)r.eligible=false;
 const f=a.residentFrame(p.slot,4,{pose:-1});if(r)r.eligible=eligible;
 assert.equal(f.sx,Math.floor(g.phase)*80);assert.equal(f.sy,(g.a.row*16+4)*128);
 assert.ok(f.eyeHeight>1.2&&f.eyeHeight<2);
}
const isoDraws=[],ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},transform(){},drawImage(...args){isoDraws.push(args)}};
for(let k=0;k<12;k++){
 const f=a.residentRestFrame(k),geo=a.restGeometry[k];
 assert.deepEqual(copy(f.origin),copy(geo.a));assert.ok(f.eyeHeight>0&&f.eyeHeight<2);
 assert.equal(f.sx,k%4*128);assert.equal(f.sy,(k>>2)*128);
 // Verify actual strategic paint path consumes exact source crop and pivot.
 a.paintPose(ctx,()=>{}, {k,flat:k>=5&&k<=8,sign:1,X:0,Y:0,ax:geo.a[0],ay:geo.a[1],sx:0,sy:0,rx:1,ry:1,angle:0});
 const draw=isoDraws.at(-1);
 assert.deepEqual(draw.slice(1),[f.sx,f.sy,f.w,f.h,-f.origin[0],-f.origin[1],f.w,f.h]);
 summary.restLandmarks.push({pose:k,kind:f.kind,eyeHeight:+f.eyeHeight.toFixed(3),baseZ:+f.baseZ.toFixed(3),eyeDx:+f.eyeDx.toFixed(3),pitch:f.posePitch});
}
for(const side of ['left','right']){
 adapter=a.setup(side);
 const s0=snap(),raw0=a.world().people.map((p,i)=>copy(a.world().locate(i)));
 summary.camps[side]=s0.actors.map(p=>({id:p.id,pose:p.poseId,eyeHeight:+p.eyeHeight.toFixed(3),offset:+(p.visualX-p.x).toFixed(3),eyeOffset:+(p.eyeX-p.x).toFixed(3),eyeClamped:!!p.eyeClamped}));
 for(let i=0;i<5;i++){
   const p=s0.actors[i],slot=a.He[i].slot,rr=raw0[i];
   assert.equal(p.x,rr.x);assert.equal(p.y,rr.y);assert.equal(p.z,rr.z);
   assert.equal(p.visualX-p.x,p.poseId>=4&&p.poseId<=8?-.75:0);
   const f=adapter.getActorFrame(p.id,Math.PI/2);assert.equal(f.pose,p.poseId);
   if(p.poseId>=0)assert.deepEqual(copy(f.origin),copy(a.restGeometry[p.poseId].a));
 }
 assert.equal(a.phase(),0);
 for(let i=0;i<10;i++)snap();
 assert.equal(a.phase(),0);assert.deepEqual(a.world().people.map((p,i)=>copy(a.world().locate(i))),raw0);
 // Move only the test copy's scheduled deadline to now; real chooseRest handles the transition.
 const lev0=find('lev').poseId,levSlot=a.He.find(p=>p.id==='lev').slot;
 a.restRoutine[levSlot].due=a.phase();a.cl();
 const lev1=find('lev');assert.notEqual(lev1.poseId,lev0);assert.ok(lev1.poseId>=0);assert.equal(lev1.poseId,4);
 summary.camps[side+'Transition']={from:lev0,to:lev1.poseId,minute:a.phase(),eyeHeight:+lev1.eyeHeight.toFixed(3),testDeadlineOverride:true};
}
adapter=a.setup('left');
// Shared micro gesture selected by the real schedule.
const nina=a.He.find(p=>p.id==='nina'),slot=nina.slot;
for(let i=0;i<100&&find('nina').microCode===0;i++){a.world().advance(1);a.cl()}
const state=find('nina');assert.ok(state.microCode>0);
const m2=adapter.getActorFrame('nina',a.gs.get(slot).angle+Math.PI/2-2*Math.PI/8);
assert.equal(m2.microId,a.microCell(slot,2,true));
const expected=a.residentFrame(slot,2,{details:true,strategic:true});
assert.deepEqual([m2.sx,m2.sy,m2.w,m2.h,...m2.origin],[expected.sx,expected.sy,expected.w,expected.h,...expected.origin]);
a.Sr(ctx,()=>{},slot,0,0,Math.cos(2*Math.PI/8-a.gs.get(slot).angle),Math.sin(2*Math.PI/8-a.gs.get(slot).angle),0);
assert.deepEqual(isoDraws.at(-1).slice(1),[m2.sx,m2.sy,m2.w,m2.h,-m2.origin[0],-m2.origin[1],m2.w,m2.h]);
a.changeLOD(0,1);assert.equal(a.microCell(slot,2,true),-1);
assert.equal(adapter.getActorFrame('nina',a.gs.get(slot).angle+Math.PI/2-2*Math.PI/8).microId,m2.microId);
a.changeLOD(2,1);
summary.micro={code:state.microCode,cell:m2.microId,sharedCrop:true,independentOfStrategicZoom:true,minute:a.phase()};
// Gaze belongs to the same resident record, not the renderer instance.
const t=a.phase(),before=copy(a.world().locate(0)),seq=a.clock();
assert.equal(adapter.setLook('vera',.6,.4),true);assert.equal(adapter.setLook('unknown',0,0),false);assert.equal(adapter.setLook('vera',NaN,0),false);
const looked=find('vera');assert.equal(looked.lookYaw,.6);assert.equal(looked.lookPitch,.4);assert.equal(a.gs.get(a.He[0].slot).lookYaw,.6);assert.ok(a.clock()>seq);
assert.deepEqual(copy(a.world().locate(0)),before);assert.equal(a.phase(),t);
summary.look={yaw:looked.lookYaw,pitch:looked.lookPitch,modelPositionUnchanged:true,clockUnchanged:true};
// Manual movement uses the lease and maintains gait on duplicate sync calls.
adapter=a.setup('left');const lev=a.He.find(p=>p.id==='lev'),w=a.world(),idx=a.He.indexOf(lev);
const id=lev.id,cmd=(type,extra={})=>({type,actorId:id,sessionId:'probe',...extra});
const location=copy(w.locate(idx));
assert.equal(adapter.dispatch(cmd('acquire')),true);
assert.equal(find(id).poseId,-1);assert.equal(find(id).visualX,location.x);
const baseHeading=find(id).heading;
const tick=performance.now();
assert.equal(w.possessionDispatch(cmd('drive',{forward:1,turn:0}),baseHeading,tick),true);
let moved=false;
for(let j=1;j<=5;j++){
 const result=w.possessionTick(tick+j*25,true);a.cl();
 if(w.possessionMoving(idx)){moved=true;const ph=a.gs.get(lev.slot).phase;a.cl();assert.equal(a.gs.get(lev.slot).phase,ph);assert.equal(find(id).moving,true);}
}
// Actual camp position may be obstructed in pose-facing direction; test gait preservation directly if blocked.
if(!moved){
 const p=a.gs.get(lev.slot);p.x=0;p.y=5;p.z=0;p.phase=2;a.ln(lev.slot,1,5,0,true);const ph=p.phase;a.ln(lev.slot,1,5,0,true);assert.equal(p.phase,ph);assert.equal(p.moving,true);
}
assert.equal(adapter.dispatch(cmd('release')),true);
a.Cr();assert.equal(a.gs.get(lev.slot).lookYaw,0);
summary.walking={manualMotionActuallyMoved:moved,duplicateSyncPreservesGait:true,acquisitionExitsRest:true,resetClearsLook:true};
summary.readOnlySnapshots=true;
console.log(JSON.stringify(summary,null,2));
