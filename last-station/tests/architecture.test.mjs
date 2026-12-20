import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';
import {relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GameModel,freshState} from '../js/state.js';
import {decodeSave,STORAGE_KEY,BACKUP_KEY} from '../js/persistence/storage.js';
import {forecast} from '../js/economy/rules.js';
const fixtures=JSON.parse(readFileSync(new URL('./baseline-campaigns.json',import.meta.url),'utf8'));
test('baseline fixture campaigns preserve original mechanics and ending',()=>{
 for(const {choices,expected} of fixtures){const model=new GameModel(freshState());let i=0;
 while(model.state.phase!=='end'){if(model.state.phase==='event')model.decide(choices[i++]);else model.next();}assert.equal(i,14);
 // P2 intentionally appends explanatory dawn text; preserve all other
 // baseline fields (including report deltas and crisis text) exactly.
 const actual=model.state;
 assert.ok(actual.report.text.startsWith(expected.report.text),'existing dawn report retained');
 assert.deepEqual({...actual,report:{...actual.report,text:expected.report.text}},expected);}
});
test('invalid phase saves are rejected; corrupt HTML is never rendered',()=>{
 assert.equal(decodeSave({...freshState(),day:8,phase:'event'}),null);
 assert.equal(decodeSave({...freshState(),day:2,phase:'dawn'}),null);
 assert.equal(decodeSave({...freshState(),phase:'aftermath',last:{text:'x',follow:'',deltas:'<img src=x>'}}),null);
});
test('legacy markup migrates, versioned save roundtrips, failures observable',()=>{
 const oldStorage=globalThis.localStorage;
 let value=JSON.stringify({...freshState(),phase:'aftermath',last:{text:'x',follow:'',deltas:'<span class="pos">Еда +3</span>'}});
 const original=value;const store=new Map([[STORAGE_KEY,value]]);
 globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 try{const m=new GameModel();assert.equal(m.saveStatus,'loaded');assert.deepEqual(m.state.last.deltas,{food:3});m.next();assert.equal(m.saveStatus,'saved');assert.equal(store.get(BACKUP_KEY),original);assert.deepEqual(new GameModel().state,m.state);
 globalThis.localStorage.setItem=()=>{throw Error('denied');};m.decide(0);assert.equal(m.saveStatus,'unavailable');}
 finally{globalThis.localStorage=oldStorage;}
});
test('snapshot cannot mutate model; forecast respects existing bonuses',()=>{
 const m=new GameModel(freshState());const snapshot=m.state;snapshot.workers[0]=99;assert.equal(m.state.workers[0],5);
 snapshot.workers=[5,5,5,3];snapshot.flags.tunnel='open';snapshot.flags.engineer=true;
 assert.equal(forecast(snapshot).foodIncome,9);assert.equal(forecast(snapshot).powerIncome,9);
});
test('registry assigns every source file to exactly one node',()=>{
 const registry=JSON.parse(readFileSync(new URL('../architecture.json',import.meta.url),'utf8'));
 const files=readdirSync(new URL('../src/',import.meta.url),{recursive:true,withFileTypes:true}).filter(d=>d.isFile()).map(d=>relative(fileURLToPath(new URL('../',import.meta.url)),join(d.parentPath,d.name)).replaceAll('\\','/'));
 for(const file of files){const owners=registry.nodes.filter(n=>n.paths.some(p=>p.endsWith('/')?file.startsWith(p):file===p));assert.equal(owners.length,1,file);}
});
test('standalone bundle executes UI before Phaser, preserves template and styles',()=>{
 const html=readFileSync(new URL('../play.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.ok(html.includes('<style>\n'+css+'</style>'));
 const code=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];new Script(code);
 const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',querySelector:()=>({}),append(){},classList:{toggle(){}},setAttribute(){}});return elements.get(id);};
 let requested;
 const document={getElementById:el,querySelectorAll:()=>[],addEventListener(){},createElement:()=>({}),head:{append(script){requested=script;}}};
 runInNewContext(code,{document,structuredClone,console,localStorage:{getItem:()=>null,setItem(){}}});
 assert.match(el('resources').innerHTML,/food|Еда/);assert.match(el('dayNumber').innerHTML,/01/);assert.match(requested.src,/phaser@3.90.0/);
});
