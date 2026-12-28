const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
function model(s){
 const env={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false})};
 vm.createContext(env);
 vm.runInContext(s.replace('ml();})();','Ao();En();globalThis.world={yo,He};})();'),env,{timeout:5000});
 return env.world;
}
function simulate(m,scenario){
 const w=m.yo(m.He.map(p=>p.id),true,undefined,scenario,1,false,0,true,true,true);
 w.setAuto(true);
 const summary=[];
 for(let t=0;t<1440&&!w.ended();t+=15){w.advance(15);if(w.conflict.pending){w.resolve('queue');if(w.conflict.pending)w.resolve('decline');}summary.push({now:w.now,loc:w.people.map((p,j)=>w.locate(j)),people:w.people.map(p=>[p.id,p.state,p.job?.index]),stock:w.stock,log:w.log.slice()});}
 return JSON.stringify(summary);
}
const [baseFile,changedFile]=process.argv.slice(2);
if(!baseFile||!changedFile)throw Error('Usage: node test-equivalence.cjs baseline.html candidate.html');
const source=p=>fs.readFileSync(p,'utf8').match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const baseline=model(source(baseFile)),changed=model(source(changedFile));
for(const scenario of [0,9,26])assert.equal(simulate(changed,scenario),simulate(baseline,scenario),'scenario '+scenario);
console.log('PASS: 3 deterministic existing scenarios unchanged without possession');
