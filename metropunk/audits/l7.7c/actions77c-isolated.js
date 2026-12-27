const fs=require('node:fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas')
const summary=[]
for(const side of ['left','right']){
 Oo();assert(Se.select(side));for(let i=0;i<400&&Se.stage!=='ready';i++)ir(250);assert.equal(Se.stage,'ready');pl();Kt.setAuto(false)
 Mt=2;Rt=2;Bt.people=true;Bt.stone=true;Bt.street=false;Do=1
 for(const [i,slot] of mi.entries()){
  // Test-only eligible standing state at the real actor's stationary coordinates.
  // Never use this override in gameplay; Lev normally rests sitting/lying in camp.
  const prev=restFrames[slot];restFrames[slot]=-1;microState[slot]=null
  assert.equal(Kt.activity(i),'rest')
  assert(microUpdate(slot,i,0,false,-1));const a=gs.get(slot).a,r=microState[slot]
  assert(r.eligible);let variants=0
  for(let d=0;d<16;d++){
   for(let k=0;k<(He[i].id==='nina'?7:3);k++){
    r.code=k;const ctx=createCanvas(160,160).getContext('2d')
    ctx.translate(80,128);assert(paintMicro(ctx,slot,a,d));variants++
   }
  }
  let hits=0
  for(const side of [-1,1])for(const scale of [.5,.75,1,2]){
   fe=side;he(Ve[slot][0]/32,Ve[slot][1],35,scale);tn()
   const row=as.find(x=>x[3]===slot)
   assert(row&&!row[5]);assert.equal(pickResident(as,row[0]*ls,(row[1]-row[2]/2)*ls,ls),slot);hits++
  }
  assert(microUpdate(slot,i,0,true,-1));assert(!r.eligible);assert.equal(microCell(slot,2,true),-1)
  restFrames[slot]=prev
  summary.push({side,who:He[i].id,variants,centerHits:hits,interrupted:true})
 }
}
fs.writeFileSync('micro77c/isolated.json',JSON.stringify(summary,null,2));console.log(summary)
