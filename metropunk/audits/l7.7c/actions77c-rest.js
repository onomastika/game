const f=require('fs'),assert=require('node:assert/strict')
const out='micro77c/regress-rest/',results={idle:[],scheduled:[],clicks:[],dispatch:[],view:[],full:[]}
function ready(side,auto=false){
 Oo();assert(Se.select(side));for(let i=0;i<400&&Se.stage!=='ready';i++)ir(250)
 assert.equal(Se.stage,'ready');pl();Kt.setAuto(auto);Mt=2;Bt.people=true;Bt.stone=true;Bt.street=false;Ne=4
}
function scene(side,d,scale=2,camera=2){
 fe=d;Rt=camera;he(Ve[3][0]/32,Ve[3][1],35,scale);tn()
 return as.map(x=>Array.from(x))
}
function snapshot(side,minute){
 scene(side,1,2);f.writeFileSync(out+side+'_'+String(minute).padStart(4,'0')+'.png',ri.toBuffer('image/png'))
}
const sheet=document.createElement('canvas');sheet.width=512;sheet.height=384;const ag=sheet.getContext('2d');ag.drawImage(Re.rest76,0,0)
function points(p){
 const k=p.k,w=p.flat?128:80,ar=ag.getImageData(k%4*128,(k>>2)*128,w,128).data,ps=[]
 for(let y=0;y<128;y++)for(let x=0;x<w;x++)if(ar[4*(y*w+x)+3]>128)ps.push([p.X+p.sign*(x+.5-p.ax)/2,p.Y+(y+.5-p.ay)/2])
 return ps
}
function checks(label,side,minute){
 for(let d of [-1,1])for(let scale of [.5,1,2]){
  let rows=scene(side,d,scale);assert.equal(rows.length,5)
  for(const row of rows){
   if(!row[5])continue;let count=0,bad=0,slot=row[3]
   for(const [x,y] of points(row[5])){assert(restOpaque(row[5],x,y));count++;if(pickResident(rows,x*ls,y*ls,ls)!==slot)bad++}
   results.clicks.push({label,side,minute,d,scale,slot,k:row[5].k,count,bad})
  }
 }
}
function status(){
 return mi.map((slot,i)=>({slot,k:activeRest(slot),r:restRoutine[slot]?{mode:restRoutine[slot].mode,pose:restRoutine[slot].pose,due:restRoutine[slot].due,cursor:restRoutine[slot].cursor}:null,act:Kt.activity(i),loc:Kt.locate(i)}))
}
function checkValidity(){
 for(let i=0;i<mi.length;i++){
  let slot=mi[i],q=Kt.locate(i),k=activeRest(slot);
  if(k>=0){assert.equal(Kt.activity(i),'rest');assert.equal(q.z||0,0);assert(!Kt.people[i].job);assert(Kt.depot.visit?.i!==i);assert(!Fs.has(slot))}
 }
}
for(let side of ['left','right']){
 ready(side);let seen=new Map(mi.map(slot=>[slot,new Set])),prev=status(),maxSimul=0,changes=0
 results.idle.push({side,minute:0,poses:mi.map(activeRest),due:prev.map(x=>x.r?.due??null)})
 snapshot(side,0);checks('initial',side,0)
 // Capture a regular one-minute update stream. The actual model may
 // sometimes interrupt rest for food/water; those are not scheduled changes.
 let captured=new Set([0]),floorChecked=false
 for(let j=1;j<=360;j++){
  if(Kt.conflict.pending)break
  Kt.advance(1);cl();checkValidity()
  const next=status(),n=Kt.minute,scheduled=[]
  for(let i=0;i<next.length;i++){
   const a=prev[i],b=next[i];seen.get(b.slot).add(b.k);
   if(a.k!==b.k)changes++;
   if(a.r&&b.r&&a.r.mode===side&&b.r.mode===side&&a.r.pose!==b.r.pose&&Number.isFinite(a.r.due)&&n>=a.r.due){
    const event={side,minute:n,slot:b.slot,from:a.r.pose,to:b.r.pose,oldDue:a.r.due,nextDue:b.r.due};results.scheduled.push(event);scheduled.push(event);assert(b.r.due>n);assert.notEqual(a.r.pose,b.r.pose)
   }
  }
  maxSimul=Math.max(maxSimul,scheduled.length)
  if([34,51,68,83,120,160,200].includes(n)&&!captured.has(n)){snapshot(side,n);captured.add(n);results.idle.push({side,minute:n,poses:mi.map(activeRest),due:next.map(x=>x.r?.due??null)})}
  if(activeRest(15)===4&&!floorChecked){checks('floorLev',side,n);floorChecked=true;snapshot(side,n)}
  prev=next
 }
 assert(floorChecked,side+' Lev floor not seen')
 assert(seen.get(15).has(4)&&[5,6,7,8].some(k=>seen.get(15).has(k)))
 assert(seen.get(2).size>=2&&seen.get(3).size>=2&&seen.get(5).size>=2)
 assert(maxSimul<=1,'simultaneous autonomous changes')
 results.idle.push({side,minute:Kt.minute,seen:Object.fromEntries([...seen.entries()].map(([k,v])=>[k,[...v].sort((a,b)=>a-b)])),changes,maxSimul})
 // Pause/camera/repeated rendering must not change any deadlines, frames or cursor.
 const state=JSON.stringify(status()),minute=Kt.minute
 for(let i=0;i<10;i++)cl()
 for(let camera of [0,1,2])for(let d of [-1,1]){
  const rows=scene(side,d,1,camera)
  if(camera!==2)assert(rows.every(x=>!x[5]))
  assert.equal(JSON.stringify(status()),state)
 }
 assert.equal(Kt.minute,minute);results.view.push({side,minute,unchanged:true})
}
for(let side of ['left','right']){
 ready(side);const before=JSON.stringify(status());assert(Kt.search(0));cl();checkValidity()
 assert.equal(activeRest(2),-1);assert(restRoutine[2]?.mode===null)
 // Coalesced large advances can yield at most one next pose at the next cl.
 const old=status();Kt.advance(100);cl();checkValidity();const next=status()
 for(let i=0;i<next.length;i++)if(old[i].r?.mode===side&&next[i].r?.mode===side&&next[i].r.cursor!==old[i].r.cursor){
  const who=He[i].id,cycle=restProfiles[who][side];assert.equal(next[i].r.cursor,(old[i].r.cursor+1)%cycle.length)
 }
 results.dispatch.push({side,veraOnJob:activeRest(2)===-1,coalesced:true})
 ready(side,true);let bad=0,observations=0,transitions=0,last=mi.map(activeRest),events=[];
 for(let step=0;step<1445&&!Kt.ended();step++){
  if(Kt.conflict.pending){let stage=Kt.conflict.stage,choice=stage==='offer'?'queue':'decline';events.push({minute:Kt.minute,choice});assert(Kt.resolve(choice))}
  if(step===0)Kt.search(0)
  let old=mi.map(slot=>[Ve[slot][0],Ve[slot][1],gi[slot]||0])
  Kt.advance(1);cl();
  for(let [i,slot] of mi.entries()){
   let k=activeRest(slot),q=Kt.locate(i),moved=Math.abs(Ei(q.x)-old[i][0])+Math.abs(q.y-old[i][1])+Math.abs((q.z||0)*32-old[i][2])>.001
   if(k>=0){
    observations++;if(moved||Kt.activity(i)!=='rest'||q.z||Kt.people[i].job||Kt.depot.visit?.i===i||Fs.has(slot))bad++
   }
   if(k!==last[i])transitions++;last[i]=k
  }
 }
 assert.equal(bad,0);results.full.push({side,minute:Kt.minute,observations,transitions,bad,events})
}
f.writeFileSync(out+'results.json',JSON.stringify(results,null,2))
console.log(JSON.stringify({scheduled:results.scheduled.length,idle:results.idle.filter(x=>x.seen),full:results.full,worst:results.clicks.sort((x,y)=>y.bad/y.count-x.bad/x.count).slice(0,5),view:results.view},null,2))
