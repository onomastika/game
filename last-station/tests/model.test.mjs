import test from 'node:test';
import assert from 'node:assert/strict';
import { GameModel, freshState, MAX_WORKERS, RESOURCE_META } from '../js/state.js';
import { events } from '../js/events.js';

test('Full seven-day campaign stays playable to epilogue',()=>{
  const model = new GameModel(freshState());
  let decisions=0;
  while(model.state.phase!=='end' && decisions < 25){
    if(model.state.phase==='event'){
      assert.equal(events[model.state.day-1].length,2);
      model.decide(decisions%3);
      assert.equal(model.state.phase,'aftermath');
      decisions++;
    }else model.next();
  }
  assert.equal(decisions,14);
  assert.equal(model.state.day,8);
  assert.equal(model.state.phase,'end');
  assert.equal(model.state.journal[0].text,'Семь дней после катастрофы завершились.');
  assert.ok(model.state.pop >= 0 && model.state.pop <= 140);
});

test('Refugee decisions impact population, flags and upcoming story',()=>{
  const m = new GameModel(freshState());
  m.decide(0);
  assert.equal(m.state.pop,82);
  assert.equal(m.state.flags.refugees,'all');
  assert.equal(m.state.phase,'aftermath');
  m.next();
  assert.equal(m.state.step,1);
  m.decide(0);
  m.next();
  assert.equal(m.state.day,2);
  assert.equal(m.state.phase,'dawn');
  m.next();
  assert.equal(m.state.phase,'event');
});

test('Workers cannot exceed the limit or drop below zero',()=>{
  const m = new GameModel(freshState());
  const sum = () => m.state.workers.reduce((a,b)=>a+b,0);
  assert.equal(sum(),MAX_WORKERS);
  m.adjustWorkers(0,1);
  assert.equal(sum(),MAX_WORKERS);
  m.adjustWorkers(0,-1);
  assert.equal(sum(),MAX_WORKERS-1);
  m.adjustWorkers(3,1);
  assert.equal(sum(),MAX_WORKERS);
  for(let i=0;i<10;i++)m.adjustWorkers(0,-1);
  assert.equal(m.state.workers[0],0);
});

test('The display includes safety and restart resets all flags',()=>{
  assert.equal(RESOURCE_META.guards[1],'Безопасность');
  const m = new GameModel(freshState());
  m.decide(2);
  assert.equal(m.state.flags.refugees,'none');
  m.restart();
  assert.equal(m.state.pop,70);
  assert.equal(m.state.day,1);
  assert.deepEqual(m.state.flags,{});
});

test('Reload retains old v0.1 localStorage save format',()=>{
  const original=globalThis.localStorage;
  const save=freshState();save.food=17;save.flags.engineer=true;
  globalThis.localStorage={getItem:()=>JSON.stringify(save),setItem:()=>{},removeItem:()=>{}};
  try{const m=new GameModel();assert.equal(m.state.food,17);assert.equal(m.state.flags.engineer,true);}
  finally{globalThis.localStorage=original;}
});
