const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'MetroPunk_G63.html','utf8');
const code=html.match(/<script id="gb-startup">([\s\S]*?)<\/script>/)[1];
const engine=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const scene=engine.match(/var rr=(class extends Ws\.default\.Scene\{[\s\S]*?\}\});new Ws\.default\.Game/)[1];
function setup(readyState='complete'){
  let removed=0, launches=0, reloads=0, next=1;
  const timers=new Map(), handlers={}, listeners={}, options=[{},{}], message={},retry={};
  const overlay={dataset:{},querySelector:()=>message,querySelectorAll:()=>options,firstElementChild:{append(){}},remove(){removed++}};
  message.setAttribute=()=>{};
  const context={document:{getElementById:()=>overlay,createElement:()=>retry,readyState,addEventListener:(n,f)=>listeners[n]=f},window:{addEventListener:(n,f)=>handlers[n]=f},location:{reload(){reloads++}},console:{error(){}},performance:{now:()=>100},setTimeout:(f,t)=>{const k=next++;timers.set(k,{f,t});return k},clearTimeout:k=>timers.delete(k)};
  vm.createContext(context);vm.runInContext(code,context);
  const st=context.window.GBStartup;
  return {st,context,overlay,options,retry,message,handlers,listeners,timers,start:()=>st.start(()=>launches++),get launches(){return launches},get removed(){return removed},get reloads(){return reloads},tick(delay){for(const [id,x] of [...timers])if(x.t===delay){timers.delete(id);x.f()}}};
}
const tests=[];
function test(name,fn){fn();tests.push(name);console.log('PASS',name)}
test('first launch: wait for engine and rendered frame, no double launch',()=>{
 const h=setup();assert.equal(h.start(),true);assert.equal(h.start(),false);assert.equal(h.st.state,'loading');assert.ok(h.options.every(b=>b.disabled));assert.equal(h.removed,0);h.tick(0);assert.equal(h.launches,1);h.st.frame();assert.equal(h.st.state,'ready');assert.equal(h.removed,1);assert.equal(h.timers.size,0);h.st.frame();assert.equal(h.removed,1);
});
test('DOM loading: await DOMContentLoaded',()=>{const h=setup('loading');h.start();h.tick(0);assert.equal(h.launches,0);h.listeners.DOMContentLoaded();h.tick(0);assert.equal(h.launches,1)});
test('slow startup remains recoverable without automatic reload',()=>{const h=setup();h.start();h.tick(30000);assert.equal(h.st.state,'slow');assert.equal(h.retry.hidden,false);assert.equal(h.reloads,0);h.st.frame();assert.equal(h.st.state,'ready')});
test('startup exception is visible, retry is manual',()=>{const h=setup();h.st.start(()=>{throw Error('broken')});h.tick(0);assert.equal(h.st.state,'error');assert.equal(h.removed,0);assert.equal(h.retry.hidden,false);h.retry.onclick();assert.equal(h.reloads,1)});
test('script parse and async errors are surfaced',()=>{for(const name of ['error','unhandledrejection']){const h=setup();h.start();h.handlers[name]({message:'bad',reason:Error('bad')});assert.equal(h.st.state,'error')}});
test('Phaser first frame and resize, no hidden first frame or idle redraw',()=>{
 const h=setup();h.start();h.tick(0);let dirty=true,post,visible,resizeCount=0,zoCalls=0;
 const c=h.context;Object.assign(c,{Ws:{default:{Scene:class{},Core:{Events:{POST_RENDER:'postrender'}}}},zo:()=>{zoCalls++;return dirty}});
 const Scene=vm.runInContext('('+scene+')',c);
 const x=new Scene();x.source={width:200,height:100};x.layer={setVisible:v=>visible=v,setSizeToFrame(){}};x.meter={};x.scale={width:1600,height:904,resize(w,h){resizeCount++;this.width=w;this.height=h}};x.textures={get:()=>({setSize(){}})};x.game={events:{once:(n,f)=>{assert.equal(n,'postrender');post=f}}};
 x.update(10);assert.equal(visible,true);assert.equal(resizeCount,1);assert.equal(h.st.state,'loading');post();assert.equal(h.st.state,'ready');
 dirty=false;x.update(20);assert.equal(visible,false);
 x.source.width=300;x.update(30);assert.equal(visible,true);assert.equal(resizeCount,2);assert.equal(zoCalls,3);
});
test('engine error before first frame leaves diagnostic visible',()=>{const h=setup();h.start();h.tick(0);Object.assign(h.context,{Ws:{default:{Scene:class{}}},zo:()=>{throw Error('render')}});const Scene=vm.runInContext('('+scene+')',h.context);const x=new Scene();x.source={};x.layer={};x.update(0);assert.equal(h.st.state,'error');assert.equal(h.removed,0)});
console.log(tests.length+' startup tests passed');
