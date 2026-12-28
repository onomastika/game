'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u5/index.html','utf8');
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1],core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const {createCanvas,Image}=require('@napi-rs/canvas');
const decode=b64=>{const im=new Image();im.src=Buffer.from(b64,'base64');return im};
const fakeImages={};
for(const k of ['rest76','micro77'])fakeImages[k]=decode(engine.match(new RegExp('qa\\.'+k+'="data:image/png;base64,([^"]+)"'))[1]);
const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false}),fakeImages,decode};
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
globalThis.audit={setup,He,gs,restFrames,restHomes,restRoutine,restGeometry,restRenderX,residentFrame,residentRestFrame,residentPose,residentDirection,residentMicroCell,residentLook,microCell,paintPose,Sr,ln,cl,Cr,worldGeometry,world:()=>Kt,restState:()=>microState,changeLOD:(r,d)=>{Rt=r;Do=d},setPose:(slot,k)=>{restFrames[slot]=k},clearPose:slot=>{restFrames[slot]=-1},clock:()=>possessionSequence,phase:()=>Kt.minute};})();`;
assert.equal(engine.split('ml();})();').length,2);
vm.runInContext(engine.replace('ml();})();',code),env,{timeout:5000});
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

const samples=[],resident=base.getSnapshot().actors[0];
let observer={...resident,lookYaw:0,posePitch:0,moving:false,eyeHeight:1.6};
const adapter={...base,getSnapshot:()=>({seq:1,actors:[observer]})};
const session=api.mountPossession(host,{adapter,initialActorId:resident.id});
const frame=()=>{const cb=queued;queued=null;cb(performance.now()+16);const state=session.getState();assert.equal(state.error,'');return state.renderCounts};
function test(name,x,y,z,heading,lookPitch){
 Object.assign(observer,{x,y,z,eyeX:x,eyeY:y,heading,lookPitch});
 const stats=frame(),copy=Buffer.from(canvas.data());
 assert.equal(stats.reused,false);assert.equal(frame().reused,true);
 nodes.get('#bench').onclick();const control=frame();
 const pixels=canvas.data();let different=0;
 for(let i=0;i<copy.length;i+=4)if(copy[i]!==pixels[i]||copy[i+1]!==pixels[i+1]||copy[i+2]!==pixels[i+2])different++;
 nodes.get('#bench').onclick();
 const co=Math.cos(heading),si=Math.sin(heading),cp=Math.cos(lookPitch),sp=Math.sin(lookPitch);
 const previous=base.getScene().faces.filter(({vertices:p})=>{
 const [X,Y,Z]=[0,1,2].map(i=>p.reduce((s,v)=>s+v[i]/p.length,0));
 const r=Math.max(...p.map(v=>Math.hypot(v[0]-X,v[1]-Y,v[2]-Z)));
 const dx=X-x,dy=Y-y,dh=Z-z-observer.eyeHeight,d=dx*co+dy*si,q=d*cp+dh*sp,u=-dx*si+dy*co,v=dh*cp-d*sp;
 return !(q+r<.12||Math.abs(u)-q>r*Math.SQRT2||Math.abs(v)-q*.5625>r*Math.hypot(1,.5625));
 }).length;
 samples.push({name,...stats,previous,reference:control.submitted,different});
}
for(const dir of [-1,1]){
 const part=a.worldGeometry.passages[dir<0?0:1],yaw=dir<0?Math.PI:0;
 test('platform'+dir,82,5,0,yaw,0);
 test('diagonal'+dir,81,6,0,yaw+.7,.55);
 test('stairs'+dir,part.edge+dir*3,5.625,1.08,yaw,.18);
 test('down'+dir,part.top,5.625,3.6,yaw+Math.PI,-.45);
 test('hall'+dir,part.top+dir*2,5.625,3.6,yaw,.03);
 test('corridor'+dir,part.x,dir===1?18:-9,3.6,-dir*Math.PI/2,0);
}
session.dispose();console.log(JSON.stringify(samples,null,2));assert.ok(samples.every(s=>s.different===0));
