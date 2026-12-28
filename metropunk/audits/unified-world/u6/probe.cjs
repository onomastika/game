'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u6/index.html','utf8');
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1],core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const {createCanvas,Image}=require('@napi-rs/canvas');
const decode=b64=>{const im=new Image();im.src=Buffer.from(b64,'base64');return im};
const fakeImages={};
for(const k of ['rest76','micro77'])fakeImages[k]=decode(engine.match(new RegExp('qa\\.'+k+'="data:image/png;base64,([^"]+)"'))[1]);
const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false}),fakeImages,decode};
for(const [key,id] of [['room4','Ta'],['room5','Sa']])fakeImages[key]=decode(engine.split(id+'="data:image/png;base64,')[1].split('"')[0]);
vm.createContext(env);vm.runInContext(core,env);
const code=`
Ao();En();Er();Pn();
Re=fakeImages;Fs=new Set;gi=[];qn=[];Bt={stone:true,people:true};Rt=2;Mt=1;yt=1;Do=1;ui=true;
for(const {slot,id} of He){const a=fr.find(p=>p.id===nh[id]);gs.set(slot,{a,phase:2,angle:Math.PI/2,x:null,moving:false});Ar[a.bank]??=decode(sh[a.bank].split(",")[1])}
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
globalThis.audit={service(t,alarm=Infinity){ue=t;li=alarm;Fi=(ms,side)=>Mn(ms,side,li);Bt.near=Bt.far=true},stationTrain,ha,oa,job(flag){Kt.people[0].job=flag?{index:0}:null},setup,He,gs,restFrames,restHomes,restRoutine,restGeometry,restRenderX,residentFrame,residentRestFrame,residentPose,residentDirection,residentMicroCell,residentLook,microCell,paintPose,Sr,ln,cl,Cr,worldGeometry,world:()=>Kt,restState:()=>microState,changeLOD:(r,d)=>{Rt=r;Do=d},setPose:(slot,k)=>{restFrames[slot]=k},clearPose:slot=>{restFrames[slot]=-1},clock:()=>possessionSequence,phase:()=>Kt.minute};})();`;
assert.equal(engine.split('ml();})();').length,2);
vm.runInContext(engine.replace('ml();})();',code),env,{timeout:5000});
;(async()=>{await Promise.all(Object.values(fakeImages).map(i=>i.decode()));
const a=env.audit,base=a.setup('left');
assert.equal(fakeImages.rest76.complete,true);
const canvas=createCanvas(800,450),ctx=canvas.getContext('2d'),nodes=new Map();
let drawn=0,queued=null,handle=0;
const original=ctx.drawImage.bind(ctx);ctx.drawImage=(...args)=>{drawn++;return original(...args)};
class El {
  constructor(){this.childNodes=[];this.textContent='';this.handlers={};}
  replaceChildren(...els){this.childNodes=els}
  addEventListener(k,f){this.handlers[k]=f}
  focus(){}
  setPointerCapture(){}
  contains(){return true}
  getContext(){return ctx}
}
const root=new El();
root.querySelector=sel=>{if(!nodes.has(sel))nodes.set(sel,new El());return nodes.get(sel)};
root.querySelectorAll=()=>[];
const host={shadowRoot:root};
Object.assign(env,{window:new El(),document:new El(),AbortController,Option:class{constructor(name,id){this.text=name;this.value=id}},requestAnimationFrame:f=>{queued=f;return ++handle},cancelAnimationFrame:()=>{queued=null}});
const api=env.MetroPunkPossession;


const observer={...base.getSnapshot().actors[0],x:82,y:5,z:0,eyeX:82,eyeY:5,eyeHeight:1.6,heading:-Math.PI/2,lookYaw:0,lookPitch:0,posePitch:0,moving:false};
const adapter={...base,getSnapshot:()=>({seq:1,actors:[observer]})};
const session=api.mountPossession(host,{adapter,initialActorId:observer.id});
const results=[];
function render(label){
 const cb=queued;queued=null;cb(performance.now()+16);assert.equal(session.getState().error,'');
 const trains=adapter.getTrains();results.push([label,trains.map(t=>[t.near,t.position,t.speed,t.open])]);
 if(process.argv[3])fs.writeFileSync(process.argv[3]+'/'+label+'.png',canvas.toBuffer('image/png'));
 return Buffer.from(canvas.data());
}
a.service(1000);const approach=render('approach');
a.service(8000);const stop=render('stop');assert.ok(!stop.equals(approach));assert.ok(stop.equals(render('paused')));
for(const train of adapter.getTrains()){
 assert.equal(train.cars.length,8);assert.equal(train.cars,a.stationTrain(train.near).cars);
 for(const car of train.cars){const ref=a.oa(car.index,train.position);assert.equal(car.x,ref.x);assert.equal(car.w,ref.w)}
}
const car=a.stationTrain(false).cars[3];observer.x=observer.eyeX=82+(car.x+car.door)/32;
function iso(train){
 const image=createCanvas(1024,360),g=image.getContext('2d'),calls=[];
 const draw=g.drawImage.bind(g);g.drawImage=(...args)=>{calls.push(args);draw(...args)};
 a.ha({g,tr:(...args)=>g.setTransform(...args),X:x=>x+150,Y:()=>120,S:0,C:1,s:.5,c:1,on:()=>true,plane:()=>{},level:()=>{},r:(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)},images:fakeImages},train);
 assert.equal(calls.length,8);assert.ok(calls.every(args=>args[0]===fakeImages[train.near?'room5':'room4']));
}
iso(a.stationTrain(false));iso(a.stationTrain(true));
const paintCount=drawn;
const closed=render('closed');assert.ok(drawn>paintCount);assert.ok(new Set(new Uint32Array(closed.buffer,closed.byteOffset,closed.length/4)).size>100);a.job(true);assert.equal(a.stationTrain(false).cars.filter(c=>c.doorOpen).length,1);assert.equal(a.stationTrain(true).open,false);
iso(a.stationTrain(false));const open=render('open');assert.ok(!open.equals(closed));a.job(false);assert.ok(closed.equals(render('again')));
observer.heading=Math.PI/2;a.service(0);render('near');a.service(30000);render('departure');
a.service(70000,30000);const emergency=render('braked');a.service(100000,30000);assert.ok(emergency.equals(render('held')));
assert.equal(a.stationTrain(true).speed,0);session.dispose();console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1})
