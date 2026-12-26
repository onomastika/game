import {build} from 'esbuild'
import assert from 'node:assert/strict'
const result=await build({entryPoints:['src/world.ts'],bundle:true,write:false,format:'esm'})
const {routes,sample,alignment9}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
assert.equal(routes.length,8)
for (const path of routes){
 assert.equal(sample(path,0).z,0)
 assert.equal(sample(path,path.length).z,6.48)
 for(let i=0;i<=100;i++)assert.ok(Number.isFinite(sample(path,path.length*i/100).x))
}
for(const sign of [-1,1]){
 for(const x of [82,162,1042,1082])assert.deepEqual(alignment9(sign*x),[0,0])
 for(let x=82;x<=1082;x++)assert.ok(alignment9(sign*x).every(Number.isFinite))
}
console.log('8 routes and both tunnel profiles OK')
async function unit(name){
 const {outputFiles}=await build({entryPoints:['src/'+name+'.ts'],bundle:true,write:false,format:'esm'})
 return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
}
const {carriage}=await unit('trains')
for(const centre of [-582,0,582]){
 const cars=Array.from({length:8},(_,i)=>carriage(i,centre))
 for(let i=1;i<8;i++)assert.ok(Math.abs(cars[i].x-cars[i-1].x-cars[i-1].w)<1e-8)
 assert.ok(Math.abs(cars[0].x+cars[7].x+cars[7].w-64*centre)<1e-8)
}
assert.throws(()=>carriage(8),RangeError)
const {advanceWalker,residents}=await unit('characters')
assert.equal(residents.length,30)
assert.deepEqual(advanceWalker(0,-1,1,60),{travelled:0,heading:1})
assert.deepEqual(advanceWalker(1,1,1,60),{travelled:1,heading:-1})
const {pan,basis}=await unit('camera')
for(const idx of [0,1,2])for(const dir of [-1,1]){
 const view={idx,dir,cx:12,cz:52,tier:2,zoom:.8}
 const shifted=pan(view,30,20,1082)
 const restored=pan({...view,...shifted},-30,-20,1082)
 assert.ok(Math.abs(restored.cx-view.cx)<1e-8&&Math.abs(restored.cz-view.cz)<1e-8)
 assert.equal(pan(view,-1e6,0,1082).cx,1082)
 assert.equal(pan(view,1e6,0,1082).cx,-1082)
 assert.ok(Math.abs(basis(idx,dir,false).C**2+Math.sin(basis(idx,dir,false).a*Math.PI/180)**2-1)<1e-8)
}
console.log('Carriages, walkers and camera OK')
const {service,cycle}=await unit('service')
for(const near of [true,false]){
 const offset=near?8:27
 const at=t=>service((offset+t)*1000,near)
 assert.equal(at(0).elapsed,0)
 assert.equal(at(-1).elapsed,159)
 assert.equal(at(-1).state,'Стоянка')
 assert.equal(at(0).speed,0)
 assert.equal(at(20).speed,20)
 assert.equal(at(133).state,'Торможение')
 assert.equal(at(140).position,0)
 assert.equal(at(159).wait,1)
 assert.deepEqual(at(cycle),at(0))
}
