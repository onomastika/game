import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {bindT63g} from './runtime/t63g.mjs'
const dir=process.argv[2]||'source'
const actors=JSON.parse(readFileSync(join(dir,'actors.json')))
const bytes=Object.fromEntries(['legacy','db','f11','new10'].map(k=>[k,readFileSync(join(dir,k+'.png'))]))
const ctx={fillRect(){this.calls++},calls:0}
const normal=await bindT63g(actors,bytes)
assert.equal(normal.enabled,10)
for(let i=0;i<10;i++)for(let d=0;d<16;d++)for(let k=0;k<8;k++){
 const draw=(z,reduced=false,visible=true)=>normal.draw(ctx,i,d,k,100,130,240,z,16*z,0,0,reduced,visible)
 assert(!draw(.5)&&!draw(1,true)&&!draw(2,false,false))
 const view=((d+1)>>1)%8
 assert.equal(draw(1),view<=4)
 assert.equal(draw(2),view<=4)
}
const broken=Buffer.from(bytes.f11);broken[54]^=1
for(const f11 of [broken,undefined]){
 const degraded=await bindT63g(actors,{...bytes,f11})
 assert.equal(degraded.enabled,7)
 assert.deepEqual(degraded.problems,['f11'])
 assert(!degraded.draw(ctx,3,4,0,0,0,240,1,18,0))
}
assert.equal((await bindT63g([...actors].reverse(),bytes)).enabled,10)
const wrong=structuredClone(actors);wrong[0].row=1;wrong[1].origin[0]++
assert.equal((await bindT63g(wrong,bytes)).enabled,8)
assert.equal((await bindT63g(actors,{})).enabled,0)
console.log('OK 10/10, 1280 walk cells, 5 modes, changed/missing atlas, reordered actors, bad row/origin, no banks')
