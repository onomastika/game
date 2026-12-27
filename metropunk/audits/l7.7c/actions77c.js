const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),out='micro77c/'
const atlasMeta=require('./micro77-atlas.json'),result={atlas:atlasMeta.stats,walkCells:0,renderedCells:0,idle:[],full:[],pauseAndZoom:[],dispatch:[],special:[],skip:[],fallback:[]}
const oldArt=await Promise.all(['crowd','poses','special'].map(n=>loadImage('../l75/'+n+'.png')))
const compareA=createCanvas(80,128).getContext('2d'),compareB=createCanvas(80,128).getContext('2d')
const pixel=(g)=>Buffer.from(g.getImageData(0,0,80,128).data)
const eq=()=>assert(pixel(compareA).equals(pixel(compareB)))
const cell=(g,source,k,row)=>{g.clearRect(0,0,80,128);g.drawImage(source,k*80,row*128,80,128,0,0,80,128)}
const group={vera:3,oleg:1,ira:5,lev:6}
function ready(side,auto=false){
 Oo();assert(Se.select(side));for(let i=0;i<400&&Se.stage!=='ready';i++)ir(250)
 assert.equal(Se.stage,'ready');pl();Kt.setAuto(auto);Mt=2;Rt=2;fe=1;Bt.people=true;Bt.stone=true;Bt.street=false;Ne=4;Do=1
}
function scene(d=1,scale=2,camera=2){
 fe=d;Rt=camera;he(Ve[3][0]/32,Ve[3][1],35,scale);tn();return as
}
function status(){return mi.map((slot,i)=>{let r=microState[slot];return {slot,who:He[i].id,rest:activeRest(slot),eligible:!!r?.eligible,code:r?.code??0,count:r?.count??0,due:Number.isFinite(r?.due)?r.due:null,phase:r?.phase??-1}})}
function checkValid(){
 for(const [i,slot] of mi.entries()){
  const r=microState[slot]
  if(r?.eligible){assert(activeRest(slot)<0);assert.equal(Kt.activity(i),'rest');assert(!Kt.people[i].job);assert(!Kt.locate(i).z);assert(Kt.depot.visit?.i!==i);assert(!Fs.has(slot))}
 }
}
ready('left');scene()
for(const p of He){
 const a=gs.get(p.slot).a,n=p.id==='nina',src=oldArt[n?1:0],rr=n?1:group[p.id]
 for(let d=0;d<16;d++){
  for(let k=0;k<8;k++){cell(compareA,Ar[a.bank],k,a.row*16+d);cell(compareB,src,k,rr*16+d);eq();result.walkCells++}
  const codes=n?[12,13,14,15,16,17,18]:[9,8,10]
  for(const [code,k] of codes.entries()){
   cell(compareA,src,k,rr*16+d)
   const id=MICRO_ART.map[p.id][d][code],[x,y,w,h,l,t]=MICRO_ART.rect[id]
   compareB.clearRect(0,0,80,128);compareB.drawImage(Re.micro77,x,y,w,h,l,t,w,h);eq();result.renderedCells++
  }
 }
}
for(let k=0;k<4;k++){
 cell(compareA,oldArt[2],k+4,0)
 const [x,y,w,h,l,t]=MICRO_ART.rect[MICRO_ART.special[k]]
 compareB.clearRect(0,0,80,128);compareB.drawImage(Re.micro77,x,y,w,h,l,t,w,h);eq();result.renderedCells++
}
const video=createCanvas(976,608),vg=video.getContext('2d')
function capture(side,n){
 scene(1,2);vg.fillStyle='#1a2934';vg.fillRect(0,0,976,608)
 vg.fillStyle='#fff8e8';vg.font='bold 24px sans-serif';vg.fillText('MetroPunk · L7.7c',22,36);vg.font='17px sans-serif';vg.fillStyle='#bdcbd1';vg.fillText('Изометрия · 2× · +'+n+' игровых мин',22,62)
 vg.imageSmoothingEnabled=false;vg.drawImage(ri,275,205,1080,586,0,78,976,530)
 fs.writeFileSync(out+'video'+String(n).padStart(3,'0')+'.png',video.toBuffer('image/png'))
}
for(const side of ['left','right']){
 ready(side);scene()
 let previous=status(),starts=[],counts={},overlap=0,active=0,seen={}
 for(let n=0;n<=360;n++){
  if(n){Kt.advance(1);cl();checkValid()}
  const s=status()
  for(const q of s){
   const p=previous.find(x=>x.slot===q.slot)
   if(q.count>p.count){starts.push({minute:Kt.minute,who:q.who,code:q.code});counts[q.who]=(counts[q.who]??0)+1}
   if(q.eligible&&q.code>0)(seen[q.who]??=new Set).add(q.code)
  }
  if(s.filter(x=>x.eligible&&x.code>0).length>1)overlap++
  if(s.some(x=>x.eligible&&x.code>0))active++
  if(side==='left'&&n<=100)capture(side,n)
  previous=s
 }
 result.idle.push({side,minute:Kt.minute,counts,activeMinutes:active,overlapMinutes:overlap,starts,seen:Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v]]))})
 assert(counts.nina>=3)
 // Zoom and mirrored camera cannot change simulation state and cannot run a gesture.
 const snap=JSON.stringify(status())
 for(const d of [-1,1])for(const scale of [.5,.75,1,2])for(const camera of [0,1,2]){
  scene(d,scale,camera);const r=microState[4],code=r.code,s=2
  for(let j=0;j<4;j++)cl()
  assert.equal(JSON.stringify(status()),snap)
  if(camera!==2)assert.equal(microCell(4,2),-1)
  else if(r.eligible){
   assert.equal(microCell(4,2,false),MICRO_ART.map.nina[s][0])
   if(scale<.7)assert.equal(microCell(4,s),MICRO_ART.map.nina[s][0])
  }
 }
 result.pauseAndZoom.push({side,combos:24,unchanged:true})
 // Graphic fallback for unsupported directions and missing asset, using actual renderer.
 scene(1,2);let r=microState[4];assert(r.eligible);let old=r.code;r.code=9
 for(let d=0;d<16;d++){
  const index=microCell(4,d,true)
  if(d===2)assert.equal(index,MICRO_ART.special[2]);
  else assert(MICRO_ART.map.nina[d].includes(index))
 }
 Do=4;assert.equal(microCell(4,2),MICRO_ART.map.nina[2][0]);Do=1
 let img=Re.micro77;delete Re.micro77;assert.equal(microCell(4,2,true),-1);Re.micro77=img;r.code=old
 result.special.push({side,directions:16,specialDirection:2,otherDirections:'generic',fastSpeed:'neutral'});result.fallback.push({side,missingAtlas:'base'})
 ready(side);assert(Kt.search(0));cl();checkValid();assert(!microState[2]?.eligible);assert.equal(microCell(2,2,true),-1)
 result.dispatch.push({side,immediate:true})
 ready(side);scene()
 // Long jumps don't replay historical phases: no more than one gesture start per character per cl.
 const prev=status();Kt.advance(100);cl();checkValid();const after=status()
 for(const q of after)assert(q.count-prev.find(x=>x.slot===q.slot).count<=1)
 result.skip.push({side,oneOrZero:true})
 // Full day including walk/rest/job interruptions, a variety of directions and changing pose states.
 ready(side,true);let observations=0,events=0,eligible=new Set,gestured=new Set,previousFull=status()
 for(let n=0;n<1445&&!Kt.ended();n++){
  if(Kt.conflict.pending)assert(Kt.resolve(Kt.conflict.stage==='offer'?'queue':'decline'))
  if(n===0)Kt.search(0)
  const positions=mi.map(slot=>[...Ve[slot].slice(0,2),gi[slot]||0])
  Kt.advance(1);cl();checkValid()
  let s=status()
  for(const [i,q] of s.entries()){
   const p=positions[i],v=Ve[q.slot],delta=Math.abs(p[0]-v[0])+Math.abs(p[1]-v[1])+Math.abs(p[2]-(gi[q.slot]||0))
   if(q.eligible){observations++;eligible.add(q.who);assert(delta<.001);if(q.code>0)gestured.add(q.who)}
   if(q.count>previousFull[i].count)events++
  }
  previousFull=s
 }
 result.full.push({side,minute:Kt.minute,observations,events,eligible:[...eligible],gestured:[...gestured],conflicts:0})
}
fs.writeFileSync(out+'results.json',JSON.stringify(result,null,2))
console.log(JSON.stringify({...result,idle:result.idle.map(({starts,...k})=>k)},null,2))
