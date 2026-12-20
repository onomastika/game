import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,RESOURCE_META} from '../js/state.js';
import {applyChanges} from '../js/economy/rules.js';
import {settleEconomy} from '../js/economy/day.js';
import {previewPolicyEffects,applyPolicies} from '../js/society/policies.js';
test('simultaneous crises report actual losses and all shortages',()=>{
  const state={...freshState(),day:4,pop:1,food:0,water:0,power:0,workers:[0,0,0,0]};
  const logs=[];const report=settleEconomy(state,d=>applyChanges(state,d),(m)=>logs.push(m));
  assert.equal(state.pop,0);
  assert.match(report.lines.join(' '),/еда:.*вода:.*энергия:/);
  for(const word of ['Голод','Вода','тьму','медиков'])assert.ok(report.extra.includes(word),word);
  assert.equal(logs.filter(l=>l.includes('погиб')).length,1);
  assert.ok(logs.some(l=>l.includes('один житель')));
});
test('social policy previews are isolated and apply in stable order',()=>{
  const state={...freshState(),day:6,flags:{labor:'committee',engineer:true,investigation:true}};
  const effects=previewPolicyEffects(state);
  assert.deepEqual(effects.map(x=>x.id),['labor-committee','engineering-support','investigation']);
  effects[0].delta.trust=99;
  const applied=[],lines=[];applyPolicies(state,d=>applied.push(d),lines);
  assert.deepEqual(applied,[{trust:1},{power:1},{guards:3,trust:2}]);
  assert.equal(lines.length,1);
  assert.equal(previewPolicyEffects({...state,day:5}).length,2);
});
import {trainMotion,doorwayPassengers} from '../js/world/motion.js';
import {events} from '../js/story/events.js';
import {save,load,STORAGE_KEY,CHECKPOINT_KEY} from '../js/persistence/storage.js';
test('train doors stay bounded; passengers only traverse while stopped and open',()=>{
  for(let t=0;t<34;t+=.05){const m=trainMotion(t);assert.ok(m.open>=0&&m.open<=1);if(doorwayPassengers(m.phase).length)assert.ok(m.stopped&&m.open===1);}
  const reduced=trainMotion(10,true);assert.deepEqual(reduced,trainMotion(25,true));assert.equal(reduced.x,19);
});
test('all 42 decision previews are derived and choices retain stable IDs',()=>{
  const flat=events.flat();assert.equal(flat.length,14);assert.equal(new Set(flat.map(e=>e.id)).size,14);
  const choices=flat.flatMap(e=>e.choices);assert.equal(choices.length,42);
  for(const c of choices){
    assert.ok(c[1].includes('До учёта лимитов:'));
    for(const [key,value] of Object.entries(c[2].add))if(value!==0)assert.ok(c[1].includes(RESOURCE_META[key][1]+' '+(value>0?'+':'−')+Math.abs(value)),c[0]);
  }
});
test('corrupt primary restores previous checkpoint and preserves original bytes',()=>{
  const original=globalThis.localStorage;const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  try{const first=freshState();assert.equal(save(first),'saved');const second={...first,food:first.food-1};assert.equal(save(second),'saved');
    assert.ok(store.has(CHECKPOINT_KEY));store.set(STORAGE_KEY,'broken');const restored=load();assert.equal(restored.status,'invalid');assert.deepEqual(restored.state,first);
    assert.equal(store.get(STORAGE_KEY),'broken');assert.equal(save(restored.state),'saved');assert.ok([...store.entries()].some(([k,v])=>k!==STORAGE_KEY&&v==='broken'));assert.equal(load().status,'loaded');
  }finally{globalThis.localStorage=original;}
});
