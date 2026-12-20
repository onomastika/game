import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../js/state.js';
import {save,load,STORAGE_KEY,CHECKPOINT_KEY} from '../js/persistence/storage.js';
import {applyChanges,forecast,metricMax} from '../js/economy/rules.js';
import {settleEconomy} from '../js/economy/day.js';
import {applyPolicies} from '../js/society/policies.js';
import {events} from '../js/story/events.js';

test('missing primary restores valid checkpoint without modifying storage',()=>{
  const before=globalThis.localStorage, storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  try {
    const first=freshState();
    assert.equal(save(first),'saved');
    assert.equal(save({...first,food:first.food-1}),'saved');
    storage.delete(STORAGE_KEY);
    const checkpoint=storage.get(CHECKPOINT_KEY);
    assert.deepEqual(load(),{state:first,status:'invalid'});
    assert.equal(storage.get(CHECKPOINT_KEY),checkpoint);
    assert.equal(storage.has(STORAGE_KEY),false);
  } finally {globalThis.localStorage=before;}
});
test('dawn distinguishes exhausted stock from unmet demand and overflow',()=>{
  const s={...freshState(),workers:[0,0,18,0],flags:{},pop:1};
  const f=forecast(s);s.food=f.eat;s.water=f.drink;s.power=metricMax('power');
  const report=settleEconomy(s,d=>applyChanges(s,d),()=>{});
  assert.match(report.lines.join(' '),/Потребности покрыты, но запас исчерпан/);
  assert.match(report.lines.join(' '),/Не поместилось в хранилища/);
  assert.doesNotMatch(report.lines.join(' '),/Не хватило ресурсов/);
});
test('social report shows clamped effects and story reads prior decisions',()=>{
  const s={...freshState(),day:6,trust:metricMax('trust'),flags:{labor:'committee',engineer:true,investigation:true}};
  const lines=[];applyPolicies(s,d=>applyChanges(s,d),lines);
  assert.match(lines.join(' '),/0 \(предел\)/);
  assert.equal(s.trust,metricMax('trust'));
  const event=events.flat().find(e=>e.id==='escape-rumors');
  assert.notEqual(event.desc({...s,flags:{info:'public'}}),event.desc({...s,flags:{info:'scout'}}));
});
