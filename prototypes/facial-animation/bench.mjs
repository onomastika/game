import {createRequire} from 'node:module'
import os from 'node:os'
import {createFaces,paint} from './runtime/face.mjs'
import {hashes} from './runtime/data.mjs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const sample=createFaces(hashes)
const ctx=createCanvas(2000,2560).getContext('2d')
console.log(process.version,os.platform(),os.arch(),os.cpus()[0].model,createRequire(import.meta.url)('@napi-rs/canvas/package.json').version)
console.log('N V U zoom | sample median/p95 ms | sample+paint median/p95 ms | recalcs calls per frame')
function run(N,V,U,z,draw){
 const a=Array.from({length:N},(_,id)=>({face:id%U,seed:id,visible:id<V,dir:4,phase:0,since:id%8===0?0:null,zoom:z,headPx:17*z,cache:{}}))
 const visible=a.slice(0,V)
 let recalcs=0,calls=0,ms=[]
 for(let f=0;f<420;f++){
  const t=f*1000/60
  if(draw)ctx.clearRect(0,0,2000,2560)
  let count=0,updates=0
  const start=performance.now()
  if(z>=1)for(let j=0;j<V;j++){
   const p=visible[j],next=p.cache.next
   p.phase=(f>>3)%8
   const result=sample(p.cache,p,t)
   if(p.cache.next!==next)updates++
   if(result){count+=result.pixels.length/3;if(draw)paint(ctx,result,80*(j%25),128*Math.floor(j/25))}
  }
  const delta=performance.now()-start
  if(draw)ctx.getImageData(0,0,1,1)
  if(f>=60){ms.push(delta);recalcs+=updates;calls+=count}
 }
 ms.sort((x,y)=>x-y)
 return [ms[179].toFixed(5),ms[341].toFixed(5),(recalcs/ms.length).toFixed(2),(calls/ms.length).toFixed(2)]
}
for(const test of [[9,9,9,1],[500,9,9,1],[500,25,9,1],[500,100,9,1],[500,500,9,1],[500,100,1,1],[500,100,10,1],[500,500,10,.5],[500,500,10,2]]){
 const times=run(...test,false),full=run(...test,true)
 console.log(...test,'|',...times.slice(0,2),'|',...full.slice(0,2),'|',...full.slice(2))
}
