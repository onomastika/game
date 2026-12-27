import {baseline,actors,at,rates} from './compile.mjs'
import {createFaces,paint} from './runtime/face.mjs'
import {hashes,patches,anchors,index} from './runtime/data.mjs'
import {createRequire} from 'node:module'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const art={},actual={}
for(const k of Object.keys(hashes)){
 const raw=fs.readFileSync('source/'+k+'.png')
 actual[k]=createHash('sha256').update(raw).digest('hex')
 art[k]=await loadImage(raw)
}
const sample=createFaces(actual),cache={},a={visible:true,headPx:32}
const box=()=>createCanvas(80,128).getContext('2d')
const l=box(),r=box()
let checks=0
for(let n=0;n<1301;n++){
 const pose=n>=1280?n-1280:null,i=pose===null?n>>7:[0,1,8][Math.floor(pose/7)],actor=actors[i]
 Object.assign(a,{face:i,dir:(n>>3)%16,phase:n%8,pose})
 const image=pose===null?art[actor.bank]:art.poses
 const x=(pose===null?n%8:pose%7)*80,y=(pose===null?actor.row*16+a.dir:Math.floor(pose/7))*128
 for(const [zoom,emotion,t,elapsed] of [[.5,0,80,45],[1,0,80,260],[1,0,310,-1],[1,0,240,40],[2,0,20,40],[2,1,320,-1],[2,2,80,260],[2,3,320,-1],[2,4,330,-1]]){
  const now=at(i,t)
  Object.assign(a,{zoom,emotion,since:elapsed<0?null:now-elapsed})
  for(const c of [l,r]){c.clearRect(0,0,80,128);c.drawImage(image,x,y,80,128,0,0,80,128)}
  if(zoom>=1)baseline(l,i,n,0,0,now,elapsed,zoom,emotion)
  paint(r,sample(cache,a,now),0,0)
  if(Buffer.compare(l.canvas.data(),r.canvas.data()))throw Error(JSON.stringify({n,zoom,emotion,t,elapsed}))
  checks++
 }
}
console.log('RGBA',checks)
const collector=()=>({s:'',fillRect(x,y){this.s+=x+','+y+this.fillStyle}})
let timeline=0
for(let i=0;i<10;i++)for(const zoom of [1,2]){
 Object.assign(a,{face:i,dir:4,phase:0,pose:null,zoom,emotion:0,since:0})
 for(let t=0;t<12000;t+=5){
  const old=collector(),next=collector()
  baseline(old,i,i*128+32,0,0,t,t,zoom)
  paint(next,sample(cache,a,t),0,0)
  if(old.s!==next.s)throw Error(JSON.stringify({i,zoom,t,old,next}))
  timeline++
 }
}
console.log('timeline',timeline,'patches',patches.length-1,'anchor+index bytes',anchors.byteLength+index.byteLength)
for(const change of [{visible:false},{reduced:true},{zoom:.5},{headPx:8},{dir:12},{dir:16},{phase:-1},{face:10},{pose:44}])assert(!sample({}, {...a,...change},50))
assert(!createFaces()({},a,50));assert(!createFaces({new10:'bad'})({},a,50))
console.log('fallback OK')
