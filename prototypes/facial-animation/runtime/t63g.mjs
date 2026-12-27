const approved=[["01","legacy",0,40,110],["02","legacy",1,40,110],["03","legacy",2,40,110],["04","f11",0,40,116],["05","db",0,40,116],["06","f11",1,40,116],["07","db",1,40,116],["08","db",2,40,116],["09","f11",2,40,116],["10","new10",0,40,116]]
import {createFaces,paint} from './face.mjs'
import {hashes} from './data.mjs'

// Run once with the actual bytes used by the renderer, before its first frame.
export async function bindT63g(actors,bytes){
 const actual={},problems=[]
 for(const k of ['legacy','f11','db','new10']){
  try{
   const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes[k])
   const hex=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
   if(hex!==hashes[k])throw Error()
   actual[k]=hex
  }catch{problems.push(k)}
 }
 const sample=createFaces(actual)
 const slots=Array.from(actors??[],(a,i)=>{
  const face=approved.findIndex(([id])=>id===a?.id)
  if(face<0){problems.push('row '+i);return null}
  const [,k,r,x,y]=approved[face]
  if(k!==a.bank||r!==a.row||x!==a.origin?.[0]||y!==a.origin?.[1]){
   problems.push(a.id);return null
  }
  return actual[k]?{cache:{},input:{face,visible:true,seed:0},x,y}:null
 })
 return {
  problems,enabled:slots.filter(Boolean).length,
  draw(ctx,i,d,phase,footX,footY,nowMs,zoom,headPx,since=null,emotion=0,reduced=false,visible=true){
   if(zoom<1||reduced||!visible)return false
   const slot=slots[i]
   if(!slot)return false
   const {cache,input,x,y}=slot
   input.dir=d; input.phase=phase; input.zoom=zoom; input.headPx=headPx
   input.since=since; input.emotion=emotion
   const pixels=sample(cache,input,nowMs)
   if(!pixels)return false
   paint(ctx,pixels,footX-x,footY-y)
   return true
  }
 }
}
