'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]), dir=process.argv[3], sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');
const root='http://127.0.0.1:8765/', href=u=>new URL(typeof u==='string'?u:u.url,root).href;
const networkFiles=new Map([['./',html],['./index.html',html],...['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'].map(x=>['./'+x,fs.readFileSync(path.join(dir,x))])].map(([u,b])=>[href(u),b]));
const storage=new Map();let online=true,skip=0,claim=0,fetches=0;
class Request{constructor(u,o={}){this.url=href(u);this.method=o.method||'GET';this.mode=o.mode||'cors';this.cache=o.cache;}}
const net=async u=>{fetches++;if(!online||!networkFiles.has(href(u)))throw Error('network unavailable');return Buffer.from(networkFiles.get(href(u)));};
const caches={keys:async()=>[...storage.keys()],delete:async k=>storage.delete(k),open:async k=>{if(!storage.has(k))storage.set(k,new Map());let m=storage.get(k);return {addAll:async rs=>{let entries=await Promise.all(rs.map(async r=>{assert.equal(r.cache,'reload');return[href(r),await net(r)]}));for(let [u,b]of entries)m.set(u,b)},match:async u=>m.get(href(u))};}};
function load(source){const handlers={};const self={location:new URL(root),registration:{scope:root},addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>skip++,clients:{claim:async()=>claim++}};vm.runInNewContext(source,{self,caches,Request,URL,fetch:net});return async (k,request)=>{let p;handlers[k]({request,waitUntil:x=>p=x,respondWith:x=>p=x});return p;};}
const cache=sw.match(/const CACHE\s*=\s*['"]([^'"]+)/)[1];
(async()=>{const results=[];const check=(name)=>results.push(name);
const dispatch=load(sw);
await caches.open('mpb5-prior');await caches.open('edge-v1');await caches.open('unrelated');
await dispatch('install');assert.equal(skip,1);assert.equal(storage.get(cache).size,5);check('install caches 5 files with reload');
await dispatch('activate');assert(!storage.has('mpb5-prior'));assert(storage.has('edge-v1')&&storage.has('unrelated'));assert.equal(claim,1);check('activation removes prior candidate only');
online=false;let before=fetches;
for(let x of ['','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png']){let r=await dispatch('fetch',new Request(x,{mode:x===''||x==='index.html'?'navigate':'cors'}));assert.deepEqual(r,networkFiles.get(href(x)));}assert.equal(fetches,before);check('offline root/index and 4 assets byte-exact, no network');
assert.equal(await dispatch('fetch',new Request('https://other.invalid/file')),undefined);assert.equal(await dispatch('fetch',new Request('',{method:'POST'})),undefined);check('cross-origin and non-GET ignored');
const next=cache+'-next';let d=load(sw.replace(cache,next));await assert.rejects(d('install'));assert.equal(skip,1);assert(storage.has(cache));check('failed network install does not skipWaiting or replace active cache');
online=true;await d('install');await d('activate');assert(!storage.has(cache));assert(storage.has(next)&&storage.has('edge-v1'));online=false;for(let x of ['','index.html'])assert.deepEqual(await d('fetch',new Request(x,{mode:'navigate'})),html);check('successful update and subsequent offline navigation');
console.log(JSON.stringify({kind:'simulated ServiceWorker environment, actual script and file bytes',cache,html_sha256:crypto.createHash('sha256').update(html).digest('hex'),checks:results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
