'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'u7/index.html','utf8');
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
globalThis.audit={installPossessionUI,openPossession,closePossession,session:()=>possessionSession,bridge:possessionBridge,setup,He,gs,restFrames,restHomes,restRoutine,restGeometry,restRenderX,residentFrame,residentRestFrame,residentPose,residentDirection,residentMicroCell,residentLook,microCell,paintPose,Sr,ln,cl,Cr,worldGeometry,world:()=>Kt,restState:()=>microState,changeLOD:(r,d)=>{Rt=r;Do=d},setPose:(slot,k)=>{restFrames[slot]=k},clearPose:slot=>{restFrames[slot]=-1},clock:()=>possessionSequence,phase:()=>Kt.minute};})();`;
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

assert.match(html,/#possessionP11\{pointer-events:auto/);
const map=new El(),hud=new El(),info=new El();hud.style={};let button,overlay;
info.append=b=>{button=b};map.append=o=>{overlay=o};
env.document.getElementById=id=>({hudLayout:hud,mapScene:map,mapInfo:info})[id];
env.document.createElement=tag=>{
 const el=new El();el.setAttribute=()=>{};el.remove=()=>{overlay=null};
 el.querySelector=sel=>sel==='#mp-possession-host'?host:root.querySelector(sel);return el;
};
env.window.ready=true;a.installPossessionUI();assert.equal(button.id,'possessionP11');
const before=JSON.stringify(adapter.getSnapshot()),scene=adapter.getScene();
for(let i=0;i<5;i++){
 button.onclick();assert.ok(overlay&&hud.inert);assert.equal(a.bridge().adapter.getScene(),scene);
 const cb=queued;queued=null;cb(performance.now()+16);assert.equal(a.session().getState().error,'');
 if(i%2)overlay.handlers.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});
 else nodes.get('#mp-possession-exit').onclick();
 assert.equal(overlay,null);assert.equal(hud.inert,false);assert.equal(a.session(),null);assert.equal(queued,null);
}
assert.equal(before,JSON.stringify(adapter.getSnapshot()));
console.log('PASS 5 open/close cycles, Escape + button, same scene and unchanged snapshot, no outstanding frame');
