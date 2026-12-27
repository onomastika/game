import {hashes,banks,anchors,index,patches,palette,rates} from './data.mjs'
const speech=[0,120,200,360,720,840,960,1100,1620,1760,1840,1940,2300,2460,2840]
const accents=[1,2,1,2,2,1,2]
const idleActors=[0,1,8]
export function createFaces(actual={}){
 const ok=banks.map(k=>actual?.[k]===hashes[k]),idleOK=actual?.poses===hashes.poses
 return function sample(cache,a,now){
  const i=a.face,level=a.zoom===2&&a.headPx>=28?2:a.zoom>=1&&a.headPx>=12?1:0
  if(!level||!a.visible||a.reduced||!Number.isInteger(i)||i<0||i>=banks.length||!Number.isFinite(now))return null
  let n
  if(a.pose!=null){
   if(!idleOK||!Number.isInteger(a.pose)||a.pose<0||a.pose>=21||idleActors[Math.floor(a.pose/7)]!==i)return null
   n=1280+a.pose
  }else{
   if(!ok[i]||!Number.isInteger(a.dir)||a.dir<0||a.dir>=16||!Number.isInteger(a.phase)||a.phase<0||a.phase>=8)return null
   n=i*128+a.dir*8+a.phase
  }
  const k=n*4,flip=anchors[k+3]
  if(!flip)return null
  const start=Number.isFinite(a.since)?a.since:null,seed=a.seed>>>0
  if(cache.i!==i||cache.seed!==seed||cache.level!==level||cache.start!==start||now<cache.last||now>=cache.next){
   cache.i=i;cache.seed=seed;cache.level=level;cache.start=start
   const span=4200+i*167,period=span*2
   let t=(now+6200-((i*1733+760)%5900)+(Math.imul(seed,2654435761)>>>0)%period)%period
   if(t<0)t+=period
   const second=t>=span+360
   if(second)t-=span+360
   const cycle=second?span-360:span+360
   let lid=0,delay=cycle-t+(level===1?15:0),lip=0
   if(level===1){
    if(t<15)delay=15-t
    else if(t<185){lid=1;delay=185-t}
   }else if(t<200){
    lid=t<60||t>=140?1:2
    delay=(t<60?60:t<140?140:200)-t
   }
   if(start!==null){
    if(start>now)delay=Math.min(delay,start-now)
    else{
     const q=(now-start)*rates[i]%2840
     let b=1
     while(q>=speech[b])b++
     if(b%2)lip=level===2?1:accents[b>>1]
     delay=Math.min(delay,(speech[b]-q)/rates[i])
    }
   }
   cache.next=now+delay
   cache.state=level===1?3*lid+lip:6+2*lid+lip
  }
  cache.last=now
  const e=level===2&&Number.isInteger(a.emotion)&&a.emotion>=1&&a.emotion<=4?a.emotion:0
  const id=index[(3*i+anchors[k+2])*36+cache.state+6*e]
  if(!id)return null
  cache.pixels=patches[id];cache.x=anchors[k];cache.y=anchors[k+1];cache.sign=flip===2?-1:1
  return cache
 }
}
export function paint(ctx,p,X,Y){
 if(!p)return
 const col=ctx.fillStyle,px=p.pixels
 for(let i=0;i<px.length;i+=3){
  ctx.fillStyle=palette[px[i+2]]
  ctx.fillRect(X+p.x+p.sign*px[i],Y+p.y+px[i+1],1,1)
 }
 ctx.fillStyle=col
}
