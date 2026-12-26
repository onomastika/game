type Point={x:number,y:number,z:number,d:number,label:string}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const limit8=1082, station8=(x:number)=>x<0?'Калужская':'Профсоюзная'
// Game alignment, in metres. Smoothly join both flat station approaches.
function alignment9(x:number):[number,number]{
 const t=(Math.abs(x)-162)/880
 if(t<=0||t>=1)return [0,0]
 const a=Math.PI*t, f=Math.sin(a)**2
 return x<0?[14*f*Math.sin(2*a),-8*f*(1+.18*Math.sin(2*a))]:
 [f*(10-9*Math.sin(2*a)),-11*f*(1-.14*Math.sin(2*a))]
}
const ends=[-1,1].map(s=>{const v=10.04*(s<0?2:1)/3;return [s,v,s*(82+12.48+v+2.35)]})
const portal=Object.freeze({half:2.35,run:9.72,roof:14.6,depth:4,apron:2.75})
const lip=portal.half+portal.run, landing=(237-164-2*12.48-10.04-2*4.7-2*portal.run)/2
// 237 spans two outer landings and two outer flights.
const door=lip+landing
const profiles=new Map<string,{u:number,w:number,z:number,flat:boolean}[]>()
function profile(n:number,len:number,landing:number){
 const key=[n,len,landing].join('/')
 if(profiles.has(key))return profiles.get(key)!
 const run=(len-landing)/(2*n),rows=[]
 let u=0,h=0
 for(let i=0;i<=2*n;i++){
  const flat=i===n,w=flat?landing:run
  if(!flat)h++
  rows.push({u,w,z:h*.12,flat})
  u+=w
 }
 profiles.set(key,rows);return rows
}
function makePath(id:number){
 const [sign,v,k]=ends[((id-1)>>1)%2],q=id%2?-1:1,y=id>4?24:-14
 const points:Point[]=[],add=(x:number,y:number,z:number,label:string)=>{
 const last=points.at(-1),d=last?last.d+Math.hypot(x-last.x,y-last.y,z-last.z):0
 points.push({x,y,z,label,d})
 }
 function climb(x:number,y:number,q:number,len:number,landing:number,count:number,z:number){
 for(const t of profile(count,len,landing)){
  if(t.flat)continue
  add(x+q*t.u,y,z+t.z-.12,'Лестница')
  add(x+q*t.u,y,z+t.z,'Лестница')
 }
 add(x+q*len,y,z+.24*count,'Площадка')
 }
 // Through the unobstructed lane between gates at 5 and 6.25.
 add(sign*79,5.625,0,'Платформа')
 climb(sign*82,5.625,sign,12.48,2.4,15,0)
 add(k,5.625,3.6,'Вестибюль')
 add(k,y,3.6,'Коридор')
 climb(k+q*portal.half,y,q,portal.run,1.8,12,3.6)
 add(k+q*door,y,6.48,'Павильон')
 add(k+q*(door+portal.apron-.45),y,6.48,'Тротуар')
 add(k+q*(door+portal.apron-.45),y+(y<0?5:-5),6.48,'Тротуар')
 return {points,length:points.at(-1)!.d,id,sign,q,k,y}
}
const routes=Array.from({length:8},(_,i)=>makePath(i+1))
function sample(path:ReturnType<typeof makePath>,d:number){
 const a=path.points,i=Math.max(1,a.findIndex(p=>p.d>=clamp(d,0,path.length))),p=a[i-1],b=a[i],f=clamp((d-p.d)/(b.d-p.d),0,1)
 return {x:p.x+(b.x-p.x)*f,y:p.y+(b.y-p.y)*f,z:p.z+(b.z-p.z)*f,label:b.label}
}

export {alignment9,limit8,station8,ends,portal,door,landing,lip,profile,routes,sample}
