const assert=require('node:assert/strict'),crypto=require('node:crypto')
for(const side of ['left','right']){
 Oo();assert(Se.select(side));for(let i=0;i<400&&Se.stage!=='ready';i++)ir(250)
 assert.equal(Se.stage,'ready');pl();Kt.setAuto(true)
 const h=crypto.createHash('sha256')
 for(let step=0;step<1445&&!Kt.ended();step++){
  if(Kt.conflict.pending)assert(Kt.resolve(Kt.conflict.stage==='offer'?'queue':'decline'))
  if(step===0)Kt.search(0)
  Kt.advance(1);cl()
  h.update(JSON.stringify({minute:Kt.minute,people:Kt.people.map((p,i)=>({id:p.id,state:p.state,job:p.job||null,activity:Kt.activity(i),loc:Kt.locate(i)})),stock:Kt.stock,log:Kt.log,sites:Kt.sites,stage:Kt.stage,conflict:Kt.conflict}))
 }
 console.log(side,Kt.minute,h.digest('hex'))
}
