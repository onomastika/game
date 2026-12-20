import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
const ui=readFileSync(new URL('../src/ui/resources.ts',import.meta.url),'utf8');
test('One landscape-only UI with no portrait reminder',()=>{
  assert.equal(html.includes('rotate-notice'),false);
  assert.equal(css.includes('.rotate-notice'),false);
  assert.match(css,/orientation:portrait/);
  assert.match(css,/rotate\(90deg\)/);
  assert.equal(ui.includes('Поверните телефон'),false);
});
test('HUD keeps station, all metric cards and management windows on one screen',()=>{
  assert.match(html,/class="topbar"/);
  assert.match(html,/id="resources"/);
  assert.match(html,/id="gameViewport"/);
  assert.match(html,/class="commandbar"/);
  assert.match(html,/id="modalLayer"/);
  for(const panel of ['story','workers','residents','journal','governance','radio','settings']) assert.match(html,new RegExp('data-panel="'+panel+'"'));
  assert.match(ui,/metricKeys\.map/);
});
