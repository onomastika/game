'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u3/index.html','utf8');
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
const a=env.audit,adapter=a.setup('left');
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
const session=api.mountPossession(host,{adapter,initialActorId:'lev'});
const step=()=>{assert.ok(queued);const cb=queued;queued=null;cb(performance.now()+16);assert.equal(session.getState().error,'');assert.equal(session.getState().paused,false)};
step();process.argv[3]&&fs.writeFileSync(require('node:path').join(process.argv[3],'lev-view.png'),canvas.toBuffer('image/png'));
const old=session.getState(),input=nodes.get('#c');
input.onpointerdown({clientX:100,clientY:100,pointerId:1});
input.onpointermove({clientX:145,clientY:130,pointerId:1});input.onpointerup();step();
assert.ok(session.getState().offset>old.offset);assert.ok(session.getState().pitch>old.pitch);
const remembered=session.getState();
session.select('vera');step();process.argv[3]&&fs.writeFileSync(require('node:path').join(process.argv[3],'vera-view.png'),canvas.toBuffer('image/png'));
session.select('lev');step();assert.ok(Math.abs(session.getState().offset-remembered.offset)<1e-9);assert.ok(Math.abs(session.getState().pitch-remembered.pitch)<1e-9);
nodes.get('#level').onclick();step();assert.equal(session.getState().pitch,0);
session.dispose();assert.ok(drawn>0);
const reopened=api.mountPossession(host,{adapter,initialActorId:'vera'});const cb=queued;queued=null;cb(performance.now()+16);assert.equal(reopened.getState().error,'');reopened.dispose();
console.log('PASS: actual Canvas2D renderer mounted with DOM double; image strips drawn:',drawn,'; diagonal look, per-resident gaze restore and level verified.');
