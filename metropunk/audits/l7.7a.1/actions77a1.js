const f=require('fs'),assert=require('node:assert/strict')
const out='fix77/', results={panels:[],logic:[],clicks:[],simulation:[],issues:[]}
function ready(side){
 Oo();assert(Se.select(side));for(let i=0;i<400&&Se.stage!=='ready';i++)ir(250)
 assert.equal(Se.stage,'ready');pl();Kt.setAuto(false);Mt=2;Bt.people=true;Bt.stone=true;Bt.street=false
}
function shot(name){f.writeFileSync(out+name+'.png',ri.toBuffer('image/png'))}
function scene(side,scale,d,r=2){
 fe=d;Rt=r;Ne=15;he(Ve[3][0]/32,Ve[3][1],35,scale);tn()
 assert(yt>0);const rows=as.map(x=>Array.from(x));results.panels.push({side,scale:yt,dir:d,camera:r,actors:rows.length,ms:0})
 return rows
}

const sheet=document.createElement('canvas');sheet.width=512;sheet.height=384;const ag=sheet.getContext('2d');ag.drawImage(Re.rest76,0,0)
function shape(p){
 const k=p.k,w=p.flat?128:80,ar=ag.getImageData(k%4*128,(k>>2)*128,w,128).data,points=[]
 for(let y=0;y<128;y++)for(let x=0;x<w;x++)if(ar[4*(y*w+x)+3]>128)points.push([p.X+p.sign*(x+.5-p.ax)/2,p.Y+(y+.5-p.ay)/2])
 return points
}
let matrix=0
for(const side of ['left','right']){
 ready(side)
 results.logic.push({side,start:mi.map(activeRest)})
 for(const d of [-1,1])for(const scale of [.5,.75,1,2]){
  const start=performance.now(),rows=scene(side,scale,d)
  results.panels.at(-1).ms=+(performance.now()-start).toFixed(2)
  assert.equal(rows.length,5);matrix++
  for(let row of rows){

    const [u,c,h,slot,rr,p]=row
    if(!p)continue
    const points=shape(p)
    let misses=0,wrong=0,maskErrors=0
    for(let [x,y] of points){const hit=pickResident(rows,x*ls,y*ls,ls);if(hit!==slot)misses++;if(hit!==-1&&hit!==slot)wrong++;if(!restOpaque(p,x,y))maskErrors++}
    assert.equal(maskErrors,0)
    results.clicks.push({side,d,scale,k:p.k,slot,coverage:+(100*(1-misses/points.length)).toFixed(1),wrong:+(100*wrong/points.length).toFixed(1)})

  }
  if(scale===2||scale===.5)shot(side+'_'+d+'_'+scale)
 }
 // Other two advertised cameras. Save close-ups to compare.
 for(let r of [0,1]){const rows=scene(side,1,1,r);assert(rows.every(row=>!row[5]));shot(side+'_camera'+r)}
 // Idle/stair/cargo exclusion.
 for(let [i,slot] of mi.entries()){
  const q=Kt.locate(i);assert.equal(chooseRest(slot,i,Ei(q.x),q.y,16),-1)
  Fs.add(slot);assert.equal(activeRest(slot),-1);Fs.delete(slot)
 }
 // Confirm dispatch, advance and return. Record all rest frames really encountered.
 Kt.setAuto(true)
 let poses=new Set(),jobs=0,transitions=0,bad=0,trace=[],last=[],framesSeen=0
 let before=performance.now()
 for(let step=0;step<1440&&!Kt.ended();step++){
  if(Kt.conflict.pending){let conf=Kt.conflict,stage=conf.stage;let choice=conf.stage==='offer'?'queue':'decline';trace.push({minute:Kt.minute,choice});Kt.resolve(choice);if(Kt.conflict.pending&&Kt.conflict.stage===stage)throw Error('Conflict did not progress');}
  if(step===0)Kt.search(0)
  Kt.advance(1);cl()
  for(let [i,slot] of mi.entries()){
   const q=Kt.locate(i),act=Kt.activity(i),k=activeRest(slot)
   if(k>=0){poses.add(k);framesSeen++;if(act!=='rest'||q.z||Kt.people[i].job||Kt.depot.visit?.i===i)bad++}
   if(Kt.people[i].job)jobs++
   if(last[i]!==k){transitions++;last[i]=k}
  }
 }
 results.simulation.push({side,minute:Kt.minute,jobs,framesSeen,transitions,atRest:[...poses].sort((x,y)=>x-y),bad,trace,elapsedMs:Math.round(performance.now()-before)})
 assert.equal(bad,0)
}
for(const [w,h] of [[390,844],[844,390],[1280,800]]){
 innerWidth=w;innerHeight=h;ready('right');sl();tn()
 for(const [u,c,hh,slot,radius] of as){
  assert([u,c,hh,slot].every(Number.isFinite))
 }
 results.logic.push({viewport:[w,h],scale:yt,actors:as.length,canvas:[ri.width,ri.height]})
}

results.pointer=[]
for(const [width,height,phone,portrait] of [[1200,678,false,false],[844,390,true,false],[390,844,true,true]]){
 global.innerWidth=width;global.innerHeight=height;
 document.documentElement.classList.contains=k=>k==='phone'&&phone;
 global.matchMedia=q=>({matches:q.includes('orientation:portrait')&&portrait,addEventListener(){},addListener(){}});
 yi.getBoundingClientRect=()=>({left:20,top:30,width,height});
 for(const side of ['left','right']){
  ready(side)
  for(const d of [-1,1])for(const slot of mi){
    const rows=scene(side,1,d);
    const [u,c,h,_,rr,p]=rows.find(row=>row[3]===slot),nx=(p?p.cx:u)*ls/ee,ny=(p?p.cy:c-h/2)*ls/ne
    const x=portrait?1-ny:nx,y=portrait?nx:ny;
    const event={pointerId:1,clientX:20+x*width,clientY:30+y*height};
    yi.onpointerdown(event);yi.onpointerup(event)
    results.pointer.push({width,height,side,d,slot,selected:Ne,ok:Ne===slot})
  }
 }
}

results.maskCases=[]
for(let k=0;k<12;k++)for(let d of [-1,1])for(let scale of [.5,1,2]){
 const p=restVisual(k,300.2,200.4,d)
 const points=shape(p)
 const hits=[[p.cx,p.bottom,p.bottom-p.top,15,(p.right-p.left)/2,p]]
 for(let [x,y] of points){assert(restOpaque(p,x,y));assert.equal(pickResident(hits,x*scale,y*scale,scale),15)}
 // Exact metadata and actual alpha both checked over every atlas pixel.
 const flat=k>=5&&k<=8,width=flat?128:80,ar=ag.getImageData(k%4*128,(k>>2)*128,width,128).data
 for(let j=0;j<width*128;j++){
  const x=j%width,y=j/width|0;
  assert.equal(restOpaque(p,p.X+p.sign*(x+.5-p.ax)/2,p.Y+(y+.5-p.ay)/2),ar[4*j+3]>128)
 }
 results.maskCases.push({k,d,scale,pixels:points.length})
}
for(const side of ['left','right']){
 ready(side);scene(side,1,1);const saved=mi.map(activeRest)
 for(const r of [0,1]){Rt=r;tn();assert(as.every(a=>!a[5]));assert.deepEqual(mi.map(activeRest),saved)}
 Rt=2;tn();assert.deepEqual(mi.map(activeRest),saved)
 const x=Ve[15][0],y=Ve[15][1]
 on(15);assert.equal(yt,2);assert.equal(Qt,restRenderX(x,viewRest(15))/32);assert.equal(Ve[15][0],x);assert.equal(Ve[15][1],y)
}
results.panels.forEach(p=>assert(p.actors===5))
results.source='L7.7a.1 based on 4304e37eaa0914d31e2c7e42d02a3f94f6a4719e'
f.writeFileSync(out+'results.json',JSON.stringify(results,null,2))
console.log(JSON.stringify({matrix,simulation:results.simulation,logic:results.logic,misses:results.clicks.filter(p=>p.coverage<95).sort((a,b)=>a.coverage-b.coverage).slice(0,12)},null,2))
