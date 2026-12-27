import {service} from './service'
import {canvas,clamp,mix} from './drawing'
import {sprites} from './sprites'
import {residents as baseResidents,advanceWalker,paintPerson} from './characters'
import {layout,paintRest} from './rest'
import {paintTrain} from './trains'
import {basis,pan,projection,modes,rad,fromShift} from './camera'
import {data} from './assets'
import {alignment9,limit8,station8,ends,portal,door,landing,lip,profile,routes,sample} from './world'

function planDiagram(){
 const p=$('alignment').getContext('2d'),X=x=>1050+(x+1.67)*8,Y=y=>260+8*y
 const b=(x,y,w,d,col)=>{p.fillStyle=col;p.fillRect(X(x),Y(y),w*8,d*8)}
 function label(x,y,t,color='#e7f2ee',font='22px Arial',align='center'){p.fillStyle=color;p.font=font;p.textAlign=align;p.fillText(t,x,y)}
 function path(x,y,u,v,col,w=2){p.strokeStyle=col;p.lineWidth=w;p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke()}
 p.fillStyle='#14232d';p.fillRect(0,0,2100,636)
 label(42,52,'METROPUNK    /    08.21      •      ПЛАН СОВМЕЩЕНИЯ','#ffbe79','bold 26px Arial','left')
 label(2056,52,'Игровая схема   /   8 px на метр','#b1c7d1','22px Arial','right')
 b(-125,-6,247,22,'#596777')
 for(let i of [-2.8,.4,9.6,12.8]){p.setLineDash([20,13]);path(X(-125),Y(i),X(122),Y(i),'#d9e1e1',1.5);p.setLineDash([])}
 for(let [x,w] of [[-125,69],[-34,68],[56,66]])b(x,axis-1.4,w,2.8,'#79a85f')
 for(let [side,w,k] of ends){
 for(let y of [-16,22]){b(k-16.65,y,33.3,4,'#bf976d')
 for(let q of [-1,1])b(k+q*14.36-2.29,y,4.58,4,'#e6c895')}
 b(k-2.35,-16,format.width,42,'#9ad0e6')
 b(side<0?-94.48-w:94.48,-3,w,16,'#debe8a')
 b(side<0?-94.48:82,2.5,12.48,5,'#ab8963')
 for(let y of [-16,22])for(let q of [-1,1]){
 const x=k+q*9.35
 p.strokeStyle='#ffe3ad';p.lineWidth=2;p.strokeRect(X(x-7.3),Y(y),116.8,32)
 label(X(x),Y(y)+23,'П'+((side<0?1:3)+(q>0?1:0)+(y>0?4:0)),'#1a262b','bold 20px Arial')}
 label(X(k),106,side<0?'К1   ·   4,70 м':'К2   ·   4,70 м')
 }
 b(-82,0,164,10,'#4dd7d635');p.strokeStyle='#83e2da';p.lineWidth=3;p.strokeRect(X(-82),Y(0),164*8,80)
 path(X(-122),Y(axis),X(119),Y(axis),'#ffcb73',3)
 for(let [a,z,t] of [[-82,82,'164 м   /   платформа']]){
 path(X(a),125,X(z),125,'#76cac2');for(let x of [a,z])path(X(x),118,X(x),132,'#76cac2')
 label(X(0),111,t,'#9ee4dc','bold 24px Arial')}
 for(let [i,t] of [[-4.2,'←     Профсоюзная     ←'],[14.1,'→     Профсоюзная     →']])label(X(0),Y(i)+7,t,'#faf7e9','bold 19px Arial')
 label(X(0),Y(3)+1,'ПЛАТФОРМА   164 × 10 м','#a3fff0','bold 19px Arial')
 label(X(0),Y(8.7),'Ось платформы и разделителя','#ffe1a3','bold 19px Arial')
 label(1050,542,'К1 и К2    /    4 + 25 + 9 + 4 = 42 м     •     П5–П8 зеркально','#c5e0e8','25px Arial')
 label(1050,594,'До общей оси   21 м      /      От уровня дороги до пола платформы   6,48 м','#ffc681','bold 26px Arial')
}
document.getElementById('axes').ontoggle=function(){
 const plan=$('alignment')
 fitCanvas(plan,this.open?2100:1,this.open?636:1)
 if(this.open)planDiagram()
}


const images={},$=id=>document.getElementById(id)

function travel8(x){
 x=clamp(x,-limit8,limit8)
 tier=2;open8=false;strictSide=false;idx=2
 if(Math.abs(x)>82)dir=Math.sign(x)
 go(x,Math.abs(x)>82?11.5:5,Math.abs(x)>82?34:63,all?.86:clamp(zoom,.38,1.6))
}
let wallStudy=false,ceiling=1,open8=false,modern=true,boardMs=0;let tier=2;let idx=2,dir=-1,selected=0,hits=[],zoom=.92,cx=0,cy=5,cz=63,all=false
let opts={people:true,camp:false,stone:true,near:true,far:true,soil:true,street:true,exits:true,city:true,road:true,cars:true}
const casts=[false,true].flatMap(camp=>[false,true].map(stone=>layout(baseResidents,camp,stone)))
const cast=()=>casts[2*Number(opts.camp)+Number(opts.stone)]
// Approved XZ 1.5, metres. Widths displayed rounded only.
const stops=[[-103.52,-14,150],[-97.825,5,145],[-82,5,55],[0,5,40],[82,5,55],[96.155,5,145],[100.18,-14,150]]
const display=$('scene'),el=canvas(1600,904),g=el.getContext('2d'),map=$('map'),mg=map.getContext('2d')
let W=800,H=450,scale,project,projectY,current
const surface=canvas(1,1),metro=canvas(1,1)
let metroAmount=1;let focusSide=0,anchorX=.5,anchorY=.5,lastGesture=0,automatic=true,visibility=1

let frame=null,cut=null,settle=0
// Screen height swept out by the cut at constant screen X.
// This is a display transform only. Both worlds keep the same projection.
// Convex projections of station volumes, in camera-relative pixels.
// DESIGN: slab and crown allowances. All heights measured from platform.
let sectionCache
function sectionPath(){
 const key=[idx,strictSide,dir,opts.exits].join('/')
 if(sectionCache?.key===key)return sectionCache.path
 const [C,B,S,D,c]=current,path=new Path2D()
 function volume(a,b,u,v,lo,hi){
  const pts=[]
  for(const x of [a,b])for(const y of [u,v])for(const z of [lo,hi])
   pts.push([32*(C*x-S*(y-axis)),32*(B*x+D*(y-axis)-z*c)])
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function chain(list){
   const h=[]
   for(const p of list){
    while(h.length>1){
     const a=h.at(-2),b=h.at(-1)
     if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
     h.pop()
    }
    h.push(p)
   }
   return h.slice(0,-1)
  }
  const hull=chain(pts).concat(chain(pts.reverse()))
  hull.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath()
 }
 volume(-82,82,-3,13,-1.55,4.36)
 for(const [sg,v,k] of ends){
  volume(sg*82,sg*limit8,-3,13,-1.55,3.5)
  if(!opts.exits)continue
  volume(sg*82,k,-3,13,-1.5,4.36)
  // Only the concourse reaches the street slab. The inner stair crown
  // follows the two flights instead of removing the entire sidewalk.
  volume(sg*94.48,k,-3,13,3,6.48)
  volume(sg*86,sg*91,2,8,1.4,4.85)
  volume(sg*91,sg*94.48,2,8,1.4,5.75)
  volume(k-2.35,k+2.35,-16,26,3.18,6.48)
  for(const y of [-16,22])volume(k-lip,k+lip,y,y+4,3.5,6.48)
 }
 sectionCache={key,path};return path
}
function cutCity(ctx,x,y){
 ctx.save();ctx.setTransform(2*zoom,0,0,2*zoom,2*x,2*y)
 ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1
 ctx.fillStyle='#000';ctx.fill(sectionPath());ctx.restore()
}










const format={entry:4,corridor:25,width:4.7,tracks:3,platform:10,depth:6.48}
const axis=-16+format.entry+format.corridor-format.tracks-format.platform/2
const floorZ=32*format.depth
function atPoint(u,v){
 if(!cut||tier!==0)return 0
 if(metroAmount===0)return 1
 const x=Math.floor(2*(u*W-cut.x)/cut.k),y=Math.floor(2*(v*H-cut.y)/cut.k)
 if(x<0||x>=metro.width||y<0||y>=metro.height)return 0
 if(metroAmount<.25)return 1


 if(metro.getContext('2d').getImageData(x,y,1,1).data[3]>55)return 2
 if(surface.getContext('2d').getImageData(x,y,1,1).data[3]>55)return 1
 return 0
}
function fitCanvas(node,w,h){
 if(node.width!==w)node.width=w
 if(node.height!==h)node.height=h
}
let motion=.41,asphalt=.32,running=!matchMedia('(prefers-reduced-motion: reduce)').matches
const overlay=$('traffic')
function trafficFrame(){
 if(!window.ready)return
 overlay.hidden=((tier===2||!opts.road||!opts.cars||all||zoom<=.105)&&!(walking&&opts.people&&opts.exits))
 if(overlay.hidden){if(overlay.width>1)fitCanvas(overlay,1,1);return}
 const saved=[W,H,scale,current,project,projectY]
 draw(overlay,4)
 ;[W,H,scale,current,project,projectY]=saved
}
const territory=Object.freeze({active:['platform','stair','hall','corridor','flight','landing','door','apron'],background:['road','street'],scenery:['mall']})
// A single metre-based profile for walking, stringers, treads and rails.
let route=routes[0],travelled=0,heading=1,walking=false
function startRoute(center){
 route=routes[+$('exitNo').value-1];walking=true;opts.people=opts.exits=true
 travelled=route.length*Number($('progress').value)/1000;heading=1
 if(center){tier=0;idx=route.y>5?0:1;strictSide=false;modes[0][0]=6;dir=route.y>5?-route.q:route.q;go((route.k+route.sign*82)/2,5,180,.335)}
 frame=null;update()
}
$('route').onclick=()=>{if(walking){walking=false;frame=null;update()}else{startRoute(true);running=true;playState()}}
$('exitNo').onchange=()=>{startRoute(true)}
$('progress').oninput=()=>{running=false;playState();if(!walking)startRoute(true);travelled=route.length*Number($('progress').value)/1000;frame=null;update()}
let gateLast=false,previous=0
function tick(t){
 if(window.ready&&running&&t-previous>=(eco?60:30)){
 motion=(motion+Math.min(70,t-previous)/7400)%1
 if(walking&&opts.people&&opts.exits){
 ;({travelled,heading}=advanceWalker(travelled,heading,route.length,t-previous))
 $('progress').value=1000*travelled/route.length
 }
 const sec=Math.floor(boardMs/1000)
 const oldMs=boardMs
 if(previous)boardMs+=Math.min(t-previous,250)*rate
 reportTrains()
 if(tier!==1){
 const visible=near=>{
 const a=service(boardMs,near)
 return Math.abs(a.position-cx)<112+25/zoom&&a.position!==service(oldMs,near).position
 }
 if((opts.near&&visible(true))||(opts.far&&visible(false)))animateMap()
 }
 if(sec!==Math.floor(boardMs/1000)&&tier!==1&&zoom>=.22&&Math.abs(Math.abs(cx)-82)<6+24/zoom)animateMap()
 if(walking&&idx===2&&route.sign===1&&tier!==1){
 const nearGate=Math.abs(sample(route,travelled).x-(94.48+10.04/6))<2
 if(nearGate||gateLast){frame=null;update()}
 gateLast=nearGate
 }
 previous=t;if(!pending)trafficFrame()
 }
 
}
let rate=1
function reportTrains(){
 for(const near of [true,false]){
 const a=service(boardMs,near)
 const name=near?'Белый → Профсоюзная':'Синий → Калужская'
 const text=name+' · '+a.state+' · '+(a.wait?a.wait+' с':Math.round(a.speed*3.6)+' км/ч')
 const b=$(near?'white3':'blue3')
 if(b.textContent!==text)b.textContent=text
 }
}
for(const near of [true,false])$(near?'white3':'blue3').onclick=()=>{
 opts[near?'near':'far']=true
 travel8(service(boardMs,near).position)
}
$('rate3').onclick=()=>{rate=rate===1?4:1;$('rate3').textContent='×'+rate}
$('reset3').onclick=()=>{boardMs=0;previous=0;frame=null;reportTrains();update()}
reportTrains()
function playState(){$('play').textContent=running?'Пауза':'Пуск'}
$('play').onclick=()=>{running=!running;previous=0;playState()}
$('over').onclick=()=>{running=false;motion=cx<0?.445:.54;playState();trafficFrame()}
$('opacity').oninput=e=>{asphalt=+e.target.value/100;$('percent').textContent=e.target.value+'%';frame=null;update()}
function crossing(d){
 tier=0;idx=2;dir=d;opts.road=opts.exits=opts.cars=opts.street=true;motion=.41
 go(ends[d<0?0:1][2],5,180,.245)
}
$('leftK').onclick=()=>crossing(-1);$('rightK').onclick=()=>crossing(1)
playState();
let lastPreview=-Infinity,navigating=false,navTimer=0,eco=false
function navigate(){
 if(tier===1||all||walking||wallStudy)return
 navigating=true
 clearTimeout(navTimer)
 navTimer=setTimeout(()=>{navigating=false;frame=null;update()},155)
}
$('quality').onchange=()=>{
 eco=$('quality').value==='eco'
 frame=null;update()
 try{localStorage.setItem('metroQuality',eco?'eco':'full')}catch{}
}
try{eco=localStorage.getItem('metroQuality')==='eco'}catch{}
$('quality').value=eco?'eco':'full'
function render(){
 if(tier!==0&&surface.width>1)fitCanvas(surface,1,1)
 if(tier!==0&&!navigating&&metro.width>1)fitCanvas(metro,1,1)
 if((tier===1||walking||all||wallStudy)&&!navigating){
  for(const layer of buffers)fitCanvas(layer,1,1)
 }
 const ww=800,hh=innerWidth<640?690:452
 if(tier===1||tier===2&&(!navigating||walking||all||wallStudy)){clearTimeout(settle);frame=null;cut=null;visibility=1;draw(el,tier);return}
 const [C,B,c]=projection(idx,dir),S=dir*(idx?Math.sin(modes[idx][1]*rad):strictSide?0:18/188.8),D=c===1?0:Math.sin(modes[idx][0]*rad)*C
 const overview=all||zoom<=.065;const tag=[tier,eco,wallStudy,ceiling,modern,strictSide,walking,route.id,idx,dir,hh,selected,all,overview,JSON.stringify(opts)].join('|')
 let ox=ww/2-zoom*(cx*32*C-S*(cy-axis)*32),oy=hh/2-zoom*(cx*32*B+D*(cy-axis)*32-cz*c)
 if(tier===2){
 const [bend,drop]=alignment9(cx)
 ox+=32*zoom*S*bend;oy+=32*zoom*(c*drop-D*bend)
 }
 const pad=all?0:96,py=all?0:64
 let f=frame,k=f?zoom/f.z:1
 function valid(){
 if(!f||f.tag!==tag||navigating&&!f.paint&&(opts.near||opts.far))return false
 if(all)return true
 if(k<.76||k>1.75)return false
 let x=ox-f.x*k,y=oy-f.y*k
 return x<=0&&y<=0&&x+metro.width*k/2>=ww&&y+metro.height*k/2>=hh
 }
 if(!valid()){
 if(tier===0){draw(surface,1,pad,py)
 cutCity(surface.getContext('2d'),project(0,axis),projectY(0,axis))}
 repaint=null
 draw(metro,2,pad,py)
 f=frame={x:project(0,axis),y:projectY(0,axis),z:zoom,tag,marks:hits,paint:navigating?repaint:null};k=1
 }else if(navigating&&f.paint&&motionDirty&&performanceTick-lastPreview>=(k===1?100:200)){
 lastPreview=performanceTick
 // Render the trains in the coordinate system of the padded frame.
 const liveZoom=zoom,liveW=W,liveH=H
 zoom=f.z;W=metro.width/2;H=metro.height/2
 f.paint()
 zoom=liveZoom;W=liveW;H=liveH

 }
 if(all){ox=f.x;oy=f.y}
 W=ww;H=hh;scale=zoom;current=[C,B,S,D,c]
 project=(x,y)=>ox+zoom*(C*x-S*(y-axis)*32)
 projectY=(x,y,z=0)=>oy+zoom*(B*x+D*(y-axis)*32-z*c)
 let x=ox-f.x*k,y=oy-f.y*k
 cut={x,y,k}
 metroAmount=visibility=1
 hits=f.marks.map(([a,b,h,i])=>[a+x/zoom,b+y/zoom,h,i])





 fitCanvas(el,W*2,H*2)
 g.setTransform(2,0,0,2,0,0);g.globalAlpha=1
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#101c26');bg.addColorStop(1,'#1c2a32');g.fillStyle=bg;g.fillRect(0,0,W,H)
 g.imageSmoothingEnabled=k!==1&&!eco
 function blit(tex,alpha){
 if(alpha<=0)return
 g.globalAlpha=alpha;g.drawImage(tex,x,y,tex.width*k/2,tex.height*k/2);g.globalAlpha=1
 }
 if(tier===0)blit(surface,automatic&&zoom>1?Math.max(.78,1-(zoom-1)*.12):1)
 blit(metro,1)
















 if(tier===0&&zoom>.115&&!all&&visibility>.4){
 g.fillStyle='#10202cee';g.fillRect(10,10,225,24)
 g.font='bold 11px Arial';g.fillStyle='#ffe2a3';g.textAlign='left'
 g.fillText('Разрез    /    Улица  0    ·    Зал  −6,48 м',19,26)
 }
 g.resetTransform()
 clearTimeout(settle)
 if(!navigating&&!all&&Math.abs(k-1)>.025)settle=setTimeout(()=>{frame=null;update()},170)
}
function moveView(dx,dy){
 navigate()
 ;({cx,cz}=pan({idx,dir,cx,cz,tier,zoom},dx,dy,limit8))
}
function factor(f,u=.5,v=.5,locked=false){
 const now=performance.now()
 if(tier===0&&!locked&&(!lastGesture||now-lastGesture>420||!focusSide||Math.hypot(u-anchorX,v-anchorY)>.09)){
 focusSide=atPoint(u,v)||focusSide;anchorX=u;anchorY=v
 }
 lastGesture=now
 if(all){
 const [C,B,c,l]=projection(idx,dir)
 cx=(W/2-project(0,5))/(32*zoom*C);cy=5;cz=fromShift((projectY(cx*32,5)-H/2)/zoom,c);all=false
 }
 let old=zoom;zoom=clamp(old*f,.04,4)
 moveView((u-.5)*W*(1-zoom/old),(v-.5)*H*(1-zoom/old));update()
}

function draw(el,pass,pad=0,py=0){
 const target=el.getContext("2d")
 const cache=pass===2&&((motionDirty&&!pending&&!navigating)||(navigating&&!walking&&!wallStudy&&!all&&(opts.near||opts.far)))
 let g=target
 if(pass<3)hits=[]
 const above=pass===1,below=pass===2

 const {p,a,s,c,C,S,T}=basis(idx,dir,strictSide)
 W=window.panorama?7840:800;H=window.panorama?620:innerWidth<640?690:452;W+=2*pad;H+=2*py;fitCanvas(el,W*2,H*2);g.resetTransform();g.globalAlpha=1;g.clearRect(0,0,el.width,el.height)
 if(cache)g=layerContext(0,el)
 let ox=0,oy=0
 const road=opts.road&&tier!==2

 const X=(x,y)=>ox+C*x-S*(y-5)*32,Y=(x,y)=>oy+s*(x*T+(y-5)*32*C)
 if(all){
 const pts=[[-123.17,-16],[-120.17,-12],...(opts.city&&tier!==2?[[-136.5,-22],[112.5,-22]]:[]),[119.83,-16],[116.83,-12],[-126,29],[123,29],[-126,-16],[123,-16],[-82,13],[82,13]].flatMap(([x,y])=>[tier!==1?-145:180,tier!==2&&opts.city?450:365].map(z=>[X(x*32,y),Y(x*32,y)-z*c]))
 if(tier!==2&&opts.city)for(let x of [-121,-73])pts.push([X(x*32,-22),Y(x*32,-22)-2228*c])
 let xs=pts.map(t=>t[0]),ys=pts.map(t=>t[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
 zoom=Math.min((W-32)/(r-l),(H-22)/(b-t));ox=W/zoom/2-(l+r)/2;oy=H/zoom/2-(t+b)/2
 }else{ox=W/zoom/2-X(cx*32,cy);oy=H/zoom/2-Y(cx*32,cy)+cz*c}

 if(!all&&tier===2){
 const [bend,drop]=alignment9(cx)
 ox+=32*S*bend;oy+=32*(c*drop-s*C*bend)
 }
 scale=zoom;current=[C,s*T,S,s*C,c]
 project=(x,y)=>X(x,y)*zoom;projectY=(x,y,z=0)=>(Y(x,y)-z*c)*zoom
 const tr=(a,b,c,d,e,f)=>g.setTransform(a*zoom,b*zoom,c*zoom,d*zoom,e*zoom,f*zoom)
 const r=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)}
 const plane=(x,y)=>tr(2*C,2*s*T,0,2,2*X(x,y),2*Y(x,y))
 const flat=(x,y)=>tr(2*C,2*s*T,-2*S/(s||1),2*C,2*X(x,y),2*Y(x,y))
 const level=(x,y,z)=>tr(2*C,2*s*T,-2*S/(s||1),2*C,2*X(x,y),2*(Y(x,y)+z))
 const on=(x,y,pad=200)=>X(x,y)>-pad&&X(x,y)<W/zoom+pad&&Y(x,y)>-pad&&Y(x,y)<H/zoom+pad
 function outside(x,y,rx,ry){
 const pad=C*rx+Math.abs(S)*32*ry+40
 return X(x,y)<-pad||X(x,y)>W/zoom+pad
 }
 const residents=cast()
 const [hx,hy]=residents[selected],crowd=opts.people,furnished=opts.camp
 const bg=g.createLinearGradient(0,0,0,2*H);bg.addColorStop(0,'#101c26');bg.addColorStop(1,'#1c2a32');if(tier!==0&&pass!==4)r(0,0,W*2,H*2,bg)
 g.imageSmoothingEnabled=zoom<.95
 function plaque(x,y,z,name,tone='#ecbb7b'){
 plane(x,y);g.font='bold 12px Arial';g.textAlign='center';let w=g.measureText(name).width+18
 r(-w/2,-z*c-14,w,20,'#162631');r(-w/2,-z*c+5,w,1.3,tone);g.fillStyle=tone;g.fillText(name,0,-z*c)
 }
 function slab(x,y,w,d,z,col,th=12){
 plane(x,y+d);r(0,-z*c,w,th*c,'#554f4a')
 level(x,y,-z*c);r(0,0,w,d*32*s,col)
 for(let u=0;u<w;u+=32)r(u,0,.55,d*32*s,'#302a263d')
 for(let v=0;v<d*32;v+=32)r(0,v*s,w,.54,'#292a3133')
 }
 function rail(x,y,sign,n,len,landing,z){
 const rows=profile(n,len,landing)
 plane(x,y);g.beginPath()
 const post=(u,h)=>r(u-.72,-(h+29)*c,1.44,29*c,'#625f59')
 for(let i=0;i<rows.length;i++){
  const t=rows[i],u=sign*t.u*32,h=z+t.z*32
  g.lineTo(u,-(h+29)*c)
  if(i%4===0||t.flat)post(u,h)
  if(t.flat||i===2*n){
   const end=sign*(t.u+t.w)*32
   g.lineTo(end,-(h+29)*c);post(end,h)
  }
 }
 g.strokeStyle='#37383a';g.lineWidth=3;g.stroke()
 }
 function stair(x,y,sign,d,n,len,landing,z){
 const baseZ=z
 const eight=y===22&&x>0&&sign>0;const inside=d===5
 const u=x+sign*len*32
 const stairs=profile(n,len,landing).map(t=>{
  const a=x+sign*t.u*32,b=a+sign*t.w*32
  return [Math.min(a,b),t.w*32,baseZ+t.z*32,a,t.flat]
 })
 if(inside){
 const base=Math.min(x,u)
 plane(base,y+d)
 const paint=g.createLinearGradient(0,-115*c,0,38*c)
 paint.addColorStop(0,'#7b7265');paint.addColorStop(1,'#39393b')
 for(let [l,w,h] of stairs){
 r(l-base,-h*c,w+.6,(h+37)*c,paint)
 r(l-base,-h*c,w+.6,7*c,'#b1a797')
 }
 r(0,31*c,len*32,6*c,'#302e30')
 
 }
 if(sign*S<0)stairs.reverse()
 for(let [l,w,h,k,flat] of stairs){
 plane(l,y+d);r(0,-h*c,w+.35,19*c,'#665f56')
 level(l,y,-h*c);r(0,0,w+.32,d*32*s,inside?(flat?'#a69689':'#907e73'):eight?'#988e86':'#bbb4a7');r(sign>0?0:w-1.8,0,1.8,d*32*s,'#665f57');r(sign>0?1.8:w-3.2,0,1.4,d*32*s,'#f0e4c9')
 if(eight){
 for(let j=0;j<24;j++)r((j*13.1)%w,((j*37+l)%126)*s,.66,.6,j%2?'#51443d88':'#efe7d977')
 if(flat||h-baseZ<5||h-baseZ>90)for(let j of [1,3])r(j,0,1.1,128*s,'#f2df96')
 }
 let e=sign>0?l:l+w
 tr(2*S,-2*s*C,0,2,2*X(e,y+d),2*Y(e,y+d))
 if(!flat&&S*sign<0)r(-.16,-h*c-.16,d*32+.32,3.84*c+.5,inside?'#584844':'#776e64')
 }
 if(sign*S<0)stairs.reverse()
 if(eight){
 for(const yy of [y+.1,y+2.48,y+2.66,y+3.9]){
 rail(x,yy,sign,n,len,landing,baseZ)
 for(let dh of [20,29]){
 g.beginPath();for(let t of profile(n,len,landing)){g.lineTo(t.u*32,-(baseZ+dh+t.z*32)*c);if(t.flat)g.lineTo((t.u+t.w)*32,-(baseZ+dh+t.z*32)*c)}
 g.lineWidth=2;g.strokeStyle='#44464a';g.stroke();g.lineWidth=.86;g.strokeStyle='#e0e5e6';g.stroke()
 }}
 }else for(let side of [y+.12,y+d-.12])rail(x,side,sign,n,len,landing,baseZ)
 }
 function cutaway(ax,sign,v){
 const Z=207.36, w=format.width*32, a=ax-w/2,b=ax+w/2
 function wall(x,y,len,base,top,side=false){
 if(side)tr(-2*S,2*s*C,0,2,2*X(x,y),2*Y(x,y))
 else plane(x,y)
 const H=(top-base)*c
 r(0,-top*c,len+.5,H+1,side?'#918b81':'#c8bda7')
 for(let i=0;i<len;i+=22)r(i,-top*c,1,H,'#55473733')
 for(let i=0;i<H;i+=16)r(0,-top*c+i,len,.8,'#453c382b')
 r(0,-top*c,len,7*c,'#5d5954');r(0,-top*c,len,1.5*c,'#a3947d')
 r(0,-top*c+7*c,len,2.4*c,'#fff0c1')
 r(0,-base*c-14*c,len,14*c,'#514945')
 r(0,-base*c-16*c,len,2*c,'#ad8458')
 }
 // The upper flight occupies a recessed slot in the pavement.
 const half=lip*32
 wall(ax-half,-16,2*half,115.2,Z)
 level(ax-half,-16,-Z*c)
 for(let y of [-.14,4])r(0,y*32*s,2*half,4*s,'#675f55')
 
 // Cut the pavement and the carriageway back to the edge of the passage.
 
 wall(S>0?a:b,-12,9*32,115.2,Z,true)

 // Station end, from the track wall to the concourse
 const l=sign>0?2624:b
 // Leave the tunnel lining visible beyond the end of the platform.
 wall(ax-w/2,-16,w,115.2,Z)
 
 if(sign*S>0){
 const outer=sign>0?b:a
 tr(-2*S,2*s*C,0,2,2*X(outer,-3),2*Y(outer,-3))
 r(0,-115.2*c,512,16*c,'#353336')
 r(0,-107*c,512,3*c,'#9a8772')
 r(0,-115.2*c,512,10*c,'#756d64')
 }
 plane(a,13);r(0,-103*c,w,(8)*c,'#56524f')
 }
 // Project the two flights and landing as a single passage. Clip only
 // the near masonry, never a tread, handrail, resident or collision shape.
 const stairWindows=new Map()
 function protectStair(sign){
  g.save()
  if(strictSide||!opts.exits)return
  let path=stairWindows.get(sign)
  if(!path){
   path=new Path2D()
   path.rect(-1,-1,el.width+2,el.height+2)
   const rows=profile(15,12.48,2.4),mid=rows[15]
   const knots=[[0,0],[mid.u,mid.z],[mid.u+mid.w,mid.z],[12.48,3.6]]
   const edge=(u,z,y,h)=>{
    const x=sign*(82+u)*32
    return [2*zoom*X(x,y),2*zoom*(Y(x,y)-(z*32+h)*c)]
   }
   const points=knots.map(([u,z])=>edge(u,z,2.5,34))
    .concat(knots.slice().reverse().map(([u,z])=>edge(u,z,7.5,-10)))
   // At 6 degrees leave a solid fascia below the walking surface.
   // The cut may exit through the base to avoid a thin residual strip.
   if(idx===0){
    const lipY=2*zoom*(Y(sign*82*32,26)-(115.2+32*1.44-12)*c)
    for(let i=0;i<4;i++)points[i][1]=Math.max(points[i][1],lipY)
    for(let i=4;i<8;i++)points[i][1]=Math.max(points[i][1],lipY+2*zoom)
   }
   points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
   path.closePath();stairWindows.set(sign,path)
  }
  g.resetTransform();g.clip(path,'evenodd')
 }
 function flights(ax,y){
 for(let q of [-1,1]){
 if(y===22)protectStair(Math.sign(ax))
 const nose=ax+q*75.2,lipX=ax+q*lip*32
 // DESIGN: continuous cut face and a recessed bearing at the sidewalk.
 const left=Math.min(nose,lipX),end=Math.min(lipX,ax+q*door*32)
 plane(left,y+4)
 const face=g.createLinearGradient(0,-floorZ*c,0,-104*c)
 face.addColorStop(0,'#948674');face.addColorStop(1,'#4c4844')
 for(const t of profile(12,portal.run,1.8)){
  const start=nose+q*t.u*32+(q<0?-t.w*32:0)-left
  r(start,-(115.2+32*t.z)*c,t.w*32+.45,(32*t.z+12)*c,face)
 }
 r(0,-108*c,portal.run*32,5*c,'#393533')
 plane(end,y+4)
 r(-.3,-floorZ*c,landing*32+.6,(floorZ-103.2)*c,face)
 r(0,-108*c,landing*32,5*c,'#393533')
 for(let j=0;j<landing*32;j+=32)r(j,-195*c,.8,86*c,'#352f2c44')
 if(y===22)g.restore()
 if(ax>0&&q>0&&y===22){
 plane(nose,y)
 r(0,-207*c,311,92*c,'#dad1c4')
 for(let j=0;j<311;j+=24)r(j,-207*c,.55,92*c,'#b9b0a6')
 for(let h of [143,167,191])r(0,-h*c,311,.55,'#b9b0a6')
 r(0,-195*c,311,10*c,'#50413b')
 for(const t of profile(12,9.72,1.8))r(t.u*32,-(122+t.z*32)*c,t.w*32+.3,7*c,'#796457')
 }
 stair(ax+q*75.2,y,q,4,12,9.72,1.8,115.2)
 slab(ax+q*lip*32-(q<0?landing*32:0),y,landing*32,4,floorZ,"#bfb6a5")
 }
 }
 function nearEntrances(){
 for(let [sign,v,k] of ends){
 if(strictSide&&(!walking||route.y<5||route.sign!==sign))continue
 const ax=k*32
 if(outside(ax,19.5,door*32,6.5))continue
 if(idx!==0||walking&&route.y>5&&route.sign===sign){
 protectStair(sign)
 const back=ax+(S>0?-75.2:75.2)
 tr(-2*S,2*s*C,0,2,2*X(back,13),2*Y(back,13))
 r(0,-184*c,288,69*c,'#938a7d')
 r(0,-184*c,288,3*c,'#ffedba')
 for(let q of [-1,1]){
 plane(q<0?ax-386.24:ax+75.2,22)
 r(0,-207.36*c,311.04,92.16*c,'#b7ac9b')
 for(let j=0;j<311;j+=22)r(j,-207*c,.85,92*c,'#877e70')
 for(let j=0;j<92;j+=16)r(0,(-207+j)*c,311,.7,'#877e70')
 r(0,-205*c,311,3*c,'#ffefcb')
 }g.restore()}
 slab(ax-75.2,idx===2?9:13,150.4,idx===2?17:13,115.2,'#c1b6a3')
 level(ax,idx===2?9:13,-115.2*c);r(-4,0,8,(idx===2?15:11)*32*s,'#dbb36a')
 const x=ax+(S>0?75.2:-75.2)
 tr(-2*S,2*s*C,0,2,2*X(x,13),2*Y(x,13))
 r(0,-127*c,288,24*c,'#625b54');r(0,-127*c,288,3*c,'#e6cf9f')
 if(idx===2)for(const q of [-1,1])slab(ax+q*door*32+(q<0?-88:0),22,88,4,floorZ,'#c8bfae',7)
 if(sign>0&&idx===2)passage8(ax)
 flights(ax,22)
 }
 }
 function passage8(ax){
 const z=115.2
 function cross(x,y){tr(-2*S,2*s*C,0,2*c,2*X(x,y),2*(Y(x,y)-z*c))}
 function metal(w){let t=g.createLinearGradient(0,0,w,0);['#635f60','#d5d5d0','#8b8986','#bcbbb3','#575456'].forEach((v,i)=>t.addColorStop(i/4,v));return t}
 level(ax-75,9,-z*c)
 for(let j=0;j<150;j+=25)for(let i=0;i<544;i+=32){
 r(j,i*s,24.6,31.5*s,['#a8a29a','#afa9a2','#b8b1a7','#b5ada4'][(j+i/32)%4])}
 for(let j=0;j<5;j++)r(37+2*j,0,1.3,418*s,'#928879')
 // Entrance 8. The grate crosses the passage between opposite lower flights.
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){
 const x=9+16.5*i,y=418+16*j
 r(x,y*s,16,15.6*s,'#696666')
 for(let k=1;k<16;k+=2)r(x,(y+k)*s,15.8,.85*s,'#343338')
 r(x,y*s,.85,15.6*s,'#bab8b4')}
  for(let i=0;i<25;i++)r(i*6,347*s,6,5*s,i%2?'#e1b547':'#312d30')
 // Fixed world coordinates. Cut the near wall in the management view.
 const far=ax-75
 if(S>0){
 cross(far,9)
 r(0,-92,416,92,'#dbd1c3');r(0,-92,416,13,'#514640');r(0,-7,416,7,'#857267')
 for(let j=0;j<416;j+=32)r(j,-79,.5,72,'#b8aca1')
 r(0,-41,416,.5,'#baaea3')
 for(let y of [11,14.3,16.1,18.7,20.6]){
 cross(far,y);r(-2,-71,35,71,'#504e4c');r(0,-69,31,69,metal(31));r(3,-31,7,1.5,'#29282a');r(6,-58,17,5,'#af3639')}
 }else{
 cross(ax+75,9);r(0,-92,416,92,'#d2cbbf');r(0,-92,416,13,'#514640');r(0,-7,416,7,'#857267')
 }
 g.save()
 if(S>0)g.globalAlpha=.53
 cross(ax+75,15.95);r(0,-74,123,74,'#494949');r(2,-71,119,65,'#acc5cd')
 for(let i=0;i<4;i++){
 for(let j=0;j<8;j++){
 let x=5+14*j,h=-9-i*14
 r(x,h-9,11,9,['#73545b','#35475b','#c29579','#d8d6ca','#7c323c'][(i*3+j)%5]);r(x+3,h-11,5,2,'#555057')}
 r(2,-9-i*14,119,1.6,'#fffcdb')}
 for(let i=0;i<=4;i++)r(30*i,-72,1.8,70,'#434745')
 for(let i=0;i<3;i++)r(12+i*40,-67,6,60,'#ffffff33')
 g.restore()
 if(S>0){cross(far,12.4);r(0,-67,32,67,'#283336');r(2,-66,28,64,'#8ba4aa66');r(1,-39,30,7,'#b63637')}
  for(let y of [10.8,15.5,19.9]){
 let x=ax+24
 box(x,y,z,17,17,7,'#856c5c');box(x,y,z+7,17,17,70,'#d7cdbd');box(x,y,z+77,17,17,12,'#574b48')
 }
 for(let y of [10.6,14,17.4,20.8]){
 g.save();g.globalAlpha=.18
 level(ax-75,y,-(z+90)*c);r(0,0,150,89*s,'#15131a')
 for(let n=0;n<150;n+=5)r(n,0,.7,89*s,'#0d0e12')
 for(let n=0;n<89;n+=5)r(0,n*s,150,.7,'#0d0e12')
 g.restore()
 level(ax-75,y,-(z+90)*c)
 r(0,0,150,12*s,'#373338')
 for(let n=0;n<150;n+=4)r(n,0,.55,12*s,'#736f70')
 for(let n=0;n<12;n+=4)r(0,n*s,150,.5,'#777373')
 r(41,4*s,68,3*s,'#fffce6')
 plane(ax-75,y+.37);r(0,-205*c,150,3*c,'#59545a');r(41,-204*c,68,2*c,'#fffce6')
 }
 for(let x of [ax-72,ax+72])box(x,19.9,z,5,6,86,'#979696')
 box(ax,19.9,z+85,150,6,6,'#898885')
 const tx=ax+57
 box(tx,20.85,z,25,23,18,'#b62d32');box(tx,20.85,z+18,25,23,39,'#a0a9ae')
 plane(tx,21.23);r(-10,-(z+52)*c,20,19*c,'#22232a');r(-8,-(z+50)*c,16,13*c,'#b9d8d9');r(-6,-(z+28)*c,12,2,'#363439')
 for(let yy of [12.5]){
 box(ax+56,yy,z,14,14,6,'#776259');box(ax+56,yy,z+6,14,14,72,'#d8d0c5');box(ax+56,yy,z+78,14,14,12,'#554b48')
 }
 plane(ax,12.6);r(-58,-201*c,116,17*c,'#3c3b40');r(-56,-200*c,112,15*c,'#f3f3e9')
 g.textAlign='center';g.font='bold 8px Arial';g.fillStyle='#252932';g.fillText('←     Новые Черёмушки',0,-189*c,104)
 r(-42,-198*c,9,10*c,'#eb8536');g.fillStyle='#fff';g.fillText('6',-37,-190*c)
 }
 function hall(left,width,sign){
 const z=115.2,mid=left+width/2,outer=mid+sign*width/2
 // Entrance 8. The passage and stair retain their existing axes.
 const walker=walking&&route.sign===1?sample(route,travelled):null
 const gap=walker?Math.max(0,Math.min(1,(1.7-Math.abs(walker.x-mid/32))/.7)):0
 function face8(x,y){tr(-2*S,2*s*C,0,2*c,2*X(x,y),2*(Y(x,y)-z*c))}
 function steel8(w){
 const a=g.createLinearGradient(0,0,w,0)
 ;['#525459','#bbbcb9','#edeae1','#a4a5a5','#69696c'].forEach((v,i)=>a.addColorStop(i/4,v));return a
 }
 function glassDoors8(){
 for(const j of [0,3]){
 face8(outer,2.5+j*1.25)
 r(0,-70,40,70,'#a1d4dd39')
 r(2,-68,2,66,'#e6f3f28c')
 for(let u of [0,38])r(u,-70,2,70,steel8(2))
 r(1,-37,38,7,'#b62c38')
 r(16,-34,8,1.1,'#fff3dd')
 r(19,-50,3.5,3.5,'#edce47')
 }
 face8(outer,2.5)
 r(0,-80,160,10,'#484348');r(0,-79,160,1,'#948d86')
 r(50,-79,60,8,'#fffde8')
 g.save();g.fillStyle='#272731';g.font='bold 6px Arial';g.textAlign='center';g.fillText('ВХОД   ↓',80,-73,55);g.restore()
 for(let u of [0,158])r(u,-79,2.5,79,'#535052')
 }
 function gate8(j){
 let yy=2.5+j*1.25
 box(mid,yy,z,39,9,3,'#363337')
 box(mid,yy,z+3,38,9,27,'#aaa9a6')
 plane(mid,yy+.145);r(-19,-(z+30)*c,38,27*c,steel8(38))
 r(-19,-(z+28)*c,38,1.5*c,'#66f5c2')
 face8(mid+19.2,yy-4.5/32)
 r(0,-32,9,30,steel8(9));r(0,-29,9,2,'#47ffbe')
 box(mid,yy,z+30,39,9,2,'#d1d1ce')
 level(mid+6,yy-.15,-(z+33)*c)
 r(0,0,13,9.6*s,'#3dfeb2');r(1,1*s,11,7.6*s,'#181f24');r(3,3*s,6,1*s,'#81d6d5')
 box(mid-14,yy,z+32,3,3,22,'#777779')
 box(mid-14,yy,z+54,4,4,6,'#2f3539')
 face8(mid-11.8,yy-.0625);r(.5,-58,3,3,'#5affe0')
 if(j===4)return
 face8(mid,yy)
 const shift=j===2?gap:0
 for(let side of [-1,1]){
 let w=15*(1-shift)
 if(w<.1)continue
 g.save();g.translate(side<0?4.8:35.2,0);g.scale(-side,1)
 r(0,-38,w,34,'#a5c8d05c');r(0,-38,w,.75,'#d3eceb')
 r(0,-38,w,6,'#cae1e596')
 if(w>10){r(6,-36,1,4,'#37424a');r(5,-36,3,1,'#37424a')}
 for(let k=0;k<3;k++){
 g.beginPath();for(let i=0;i<=Math.floor(w);i++)g.lineTo(i,-20+2*k+3.6*Math.sin(i*.21))
 g.lineWidth=1;g.strokeStyle='#b61d39';g.stroke()}
 g.restore()
 }
 }
 function interior8(){
 // Tile joints, tactile guide and warning strip at the stair lip.
 level(left,2.5,-z*c)
 for(let k=0;k<5;k++)r(0,(94+2*k)*s,width,1.2*s,'#92877a')
 for(let k=0;k<2;k++)r(2+k*2,0,1.2,160*s,'#f8e19a')
 for(let k=0;k<12;k++)r(6+k,0,.55,160*s,'#988e80')
 // Cut ceiling strips on both edges of the opening.
 for(let y of [1.95,7.6]){
 box(mid,y,z,17,16,6,'#80695e');box(mid,y,z+6,17,16,71,'#dbd2c2')
 box(mid,y,z+77,17,16,13,'#4a4040')
 level(left,y-.24,-(z+90)*c)
 r(0,0,width,16*s,'#383437')
 for(let i=0;i<width;i+=4)r(i,0,.6,16*s,'#7a7475')
 for(let i=0;i<16;i+=4)r(0,i*s,width,.6,'#827e7b')
 r(21,6*s,64,3*s,'#ffffee')
 }
 face8(outer,7.84)
 r(0,-90,33,90,'#d9d1c4');r(0,-90,33,12,'#4a4242')
 r(0,-5,33,5,'#716154');r(2,-70,29,70,steel8(29))
 r(4,-34,7,1.6,'#363536');r(9,-61,15,5,'#b33242')
 }
 // Sliding glass leaves parked on either side of the open centre.
 function doorGroup(){
 if(sign>0&&idx===2)return glassDoors8()
 for(let i of [-1,1]){
 let y=5+i*1.86
 if(sign>0){
 for(let k of [-.6,.6])box(outer,y+k,z,3,2,70,'#454546')
 }else box(outer,y,z,5,40,70.4,'#506472')
 tr(-2*S,2*s*C,0,2,2*X(outer+Math.sign(S)*2.6,y-.625),2*Y(outer+Math.sign(S)*2.6,y-.625))
 r(3,-(z+67)*c,34,62*c,sign>0?'#acd2e035':'#9fbfc3');r(5,-(z+65)*c,3,57*c,'#d4e8df')
 r(2,-(z+34)*c,36,3*c,sign>0?'#c63136':'#ffeec3')
 }
 box(outer,5,z+70.4,7,160,9,'#364954')
 for(let y of [4,5,6])box(outer,y,z+73,8,9,3,'#92f1bd')
 }
 if(sign>0&&idx===2)interior8()
 if(sign*S<0)doorGroup()
 // Booth, service counter, desk and framed glass.
 box(mid,-2.5,z,width*.82,5,79,'#34515b')
 box(mid,-1.8,z+30,width*.69,32,4,'#b58252')
 box(mid-12,-1.85,z+34,18,6,15,'#263843')
 box(mid+15,-2,z,16,15,19,'#924e38')
 box(mid,-.95,z,width*.82,6,29,'#556976')
 for(let i of [-.39,-.14,.14,.39])box(mid+i*width,-.95,z+29,3,5,45,'#354855')
 for(let i of [-1,1])box(mid+i*width*.27,-.95,z+29,width*.21,3,45,'#a2bdbe')
 box(mid,-.95,z+47,width*.26,3,27,'#acc8c7')
 box(mid,-.8,z+29,width*.38,13,3,'#eac181')
 box(mid,-1.7,z+74,width*.88,62,6,'#465459')
 plaque(mid,-.78,z+68,'КАССА','#f6c580');plaque(mid,-1.8,z+91,sign<0?'В1':'В2')
 for(let [a,b] of [[-3,2.5],[7.5,13]]){
 for(let y=a;y<=b;y+=1.375)box(mid,y,z,4,4,36,'#536364')
 for(let h of [9,30,36])box(mid,(a+b)/2,z+h,4,(b-a)*32,2,'#839599')
 }
 for(let j=0;j<=4;j++){
 const y=2.5+j*1.25
 if(sign>0&&idx===2){gate8(j);continue}
 if(sign>0){
 box(mid,y,z,38,10,28,'#858889')
 box(mid,y,z+28,38,10,5,'#abadac')
 box(mid+15,y,z+33,10,10,4,'#303539')
 box(mid+15,y,z+31,11,11,2,'#47ffd0')
 box(mid-13,y,z+32,3,3,22,'#636668')
 box(mid-13,y,z+53,4,4,5,'#43efb2')
 if(j<4){
 g.save();tr(-2*S,2*s*C,0,2*c,2*X(mid,y),2*(Y(mid,y)-z*c))
 r(5,-38,30,34,'#a4d3da55')
 for(let q=0;q<3;q++){g.beginPath();for(let i=0;i<30;i++)g.lineTo(i+5,-20+q*2+4*Math.sin(i*.19));g.strokeStyle='#ba3038';g.lineWidth=1;g.stroke()}
 g.restore()}
 continue}
 box(mid,y,z,32,11,31,'#72848b')
 box(mid,y,z+31,32,11,2,'#304652')
 box(mid+sign*11,y,z+33,5,8,1,'#86efc1')
 }
 if(sign*S>0)doorGroup()
 }
 function entrances(){
 for(let [sign,v,axis] of ends){
 const ax=axis*32,edge=sign*2624,vest=(sign<0?-94.48-v:94.48)*32
 if(outside(ax,0,Math.max(door*32,Math.abs(ax-edge)),16))continue
 {
 const base=Math.min(edge,sign*94.48*32),x=edge,len=12.48
  slab(base,0,len*32,10,-37,'#615d59',14)
 if(S*sign>0){
 tr(2*S,-2*s*C,0,2,2*X(x,10),2*Y(x,10))
 r(-.5,-.6,321,38*c,'#464343')
 r(0,-1,320,2,'#aa9e90')
 }

 }
 cutaway(ax,sign,v);slab(ax-format.width*16,-16,format.width*32,29,115.2,'#c1b6a3')
 {
 const x=ax+(S>0?75.2:-75.2)
 tr(-2*S,2*s*C,0,2,2*X(x,-12),2*Y(x,-12))
 r(0,-127*c,9*32,40*c,'#625b54')
 r(0, -127*c,9*32,3*c,'#e6cf9f')
 tr(-2*S,2*s*C,0,2,2*X(x,13),2*Y(x,13))
 r(0,-127*c,9*32,40*c,'#625b54')
 r(0,-127*c,9*32,3*c,'#e6cf9f')
 }
 level(ax,-14,-115.2*c);r(-4,0,8,27*32*s,'#dbb36a')
 if(!(strictSide&&walking&&route.y>5&&route.sign===sign))flights(ax,-16)
 if(idx===2){
 // Sidewalk and full-height return walls flanking the raised central passage.
 for(const q of [-1,1]){
 const sx=ax+(q<0?-door*32:75.2)
 const run=(door-portal.half)*32
 plane(sx,-12);r(0,-floorZ*c,run,(floorZ-115.2)*c,'#afa798')
 for(let n=0;n<run;n+=24)r(n,-floorZ*c,.9,(floorZ-115.2)*c,'#746b5e66')
 slab(sx,-12,run,2.15,floorZ,'#c9c1b4',7)
 g.save();g.globalAlpha=.48;plane(sx,-9.85);r(0,-floorZ*c,run,(floorZ-103)*c,'#867e73')
 for(let j=0;j<run;j+=24)r(j,-floorZ*c,.7,(floorZ-103)*c,'#4b443e88')
 r(0,-floorZ*c,run,2,'#eee2cd');r(0,-110*c,run,6*c,'#4b443d')
 g.restore()
 if(q*S>0){
 const rx=ax+q*75.2
 tr(-2*S,2*s*C,0,2,2*X(rx,-12),2*Y(rx,-12))
 r(0,-floorZ*c,2.15*32,(floorZ-115.2)*c,'#afa599')
 r(0,-floorZ*c,2.15*32,2,'#f5e6cd')
 }
 slab(q<0?sx-88:sx+run,-16,88,6.15,floorZ,'#c9c1b4',7)
 }
 }

 for(let j=0;j<6;j++){
 let yy=-11+j*4.55
 if(yy>2.5&&yy<7.5)continue;for(let i of [-1,1]){box(ax+i*72,yy,115.2,5,5,32,'#57605e');box(ax+i*72,yy,147.2,6,6,3,'#ffdc9c')}
 }
 slab(vest,-3,v*32,16,115.2,'#c1b6a3',18)
 if(sign*S<0){
 let ex=sign<0?vest+v*32:vest
 tr(2*S,-2*s*C,0,2,2*X(ex,13),2*Y(ex,13))
 r(0,-115.2*c,512,(18)*c,'#494745')
 r(0,-115.2*c,512,10*c,'#837b73')
 }
 plane(vest,-3);r(0,-floorZ*c,v*32,(floorZ-115.2)*c,'#c7baa0');r(0,-132*c,v*32,17*c,'#594945')
 
 plane(vest,-3);r(0,-floorZ*c,v*32,6*c,'#625b51');r(0,-(floorZ-6)*c,v*32,2*c,'#ffeabe')
 level(ax,5,-115.2*c);r(Math.min(0,-sign*(75+v*16)),0,75+v*16,8*s,'#dbb36a')
 const frontHall=idx===2&&sign>0&&S>0
 if(!frontHall)hall(vest,v*32,sign)
 // Rear cladding follows the two flights and the intermediate landing.
 if(zoom>.26){
 plane(edge,2.5)
 g.save();g.scale(sign,c)
 for(const [x,h,w,rise] of [[0,0,161.28,57.6],[161.28,57.6,76.8,0],[238.08,57.6,161.28,57.6]]){
 for(const [z,d,col] of [[-61,67,'#d5ccc0'],[-50,7,'#574d49'],[-9,12,'#827269'],[-62,2,'#f3ebda']]){
 g.beginPath();g.moveTo(x,z-h);g.lineTo(x+w,z-h-rise);g.lineTo(x+w,z-h-rise+d);g.lineTo(x,z-h+d);g.closePath();g.fillStyle=col;g.fill()
 }
 }
 g.restore()
 }
 stair(edge,2.5,sign,5,15,12.48,2.4,0)
 if(zoom>.26){
 for(const y of [5+sign*1.12,5+sign*1.29]){
 rail(edge,y,sign,15,12.48,2.4,0)
 }
 for(const y of [2.62,5+sign*1.12,5+sign*1.29,7.38]){
 plane(edge,y)
 for(const z of [20,29]){
 g.beginPath()
 for(const a of profile(15,12.48,2.4)){
 g.lineTo(sign*a.u*32,-(z+a.z*32)*c)
 if(a.flat||a.z>=3.59)g.lineTo(sign*(a.u+a.w)*32,-(z+a.z*32)*c)
 }
 g.lineWidth=2.6;g.strokeStyle='#44464b';g.stroke()
 g.lineWidth=1.15;g.strokeStyle='#e6ebee';g.stroke()
 }
 }
 }
 if(frontHall)hall(vest,v*32,sign)
 }
 }
 const top=128*c
 function train(near){paintTrain({g,tr,X,Y,S,C,s,c,on,plane,level,r,images},near,service(boardMs,near).position)}
 function district(){
 const Z=207.36,edge=1808
 plane(0,-22);g.save();g.translate(0,-Z*c);g.scale(1,c)
 const blend=(a,b,d,e)=>{let q=g.createLinearGradient(0,a,0,b);q.addColorStop(0,d);q.addColorStop(1,e);return q}
 r(-20500,-13000,41000,13001,blend(-1600,0,'#87aacc','#e2eced'))
 for(let i=-3;i<3;i++){
 g.save();g.translate(i*603,0);if(i%2){g.translate(603,0);g.scale(-1,1)}
 g.drawImage(images.street,0,0,2172,665,0,-175,604,175)
 r(0,-176,604,105,blend(-176,-71,'#dae5ea','#dce7ed00'));g.restore()
 }
 function panel(x,y,w,h,base){
 r(x,y,w,h,base)
 for(let k=0;k<w;k+=32)r(x+k,y,1,h,'#3e333622')
 for(let j=0;j<h;j+=26)r(x,y+j,w,1,'#39222225')
 r(x,y,w,2,'#fff6e480');r(x,y+h-5,w,5,'#2a253334')
 }
 function glass(x,y,w,h,d=41){
 r(x-2,y-3,w+4,h+6,'#454d54');r(x,y,w,h,blend(y,y+h,'#263e52','#aec5c9'))
 for(let i=0;i<w;i+=d){
 let n=Math.min(d,w-i)
 r(x+i,y,n,h,['#b5d7e612','#181c3131','#ffffff14','#41585c27'][Math.abs(Math.floor((i+x)/d))%4])
 r(x+i,y,2,h,'#c2bdad');r(x+i,y+1,n,4,'#12223163')
 }
 for(let j=49;j<h;j+=49)r(x,y+j,w,2,'#bdd0cf81')
 }
 function sign(x,y,msg,size,color,shade='#1a2229'){
 g.textAlign='center';g.font='bold '+size+'px Arial';g.fillStyle=shade;g.fillText(msg,x+2,y+3);g.fillStyle=color;g.fillText(msg,x,y)
 }
 function shops(x,w){
 for(let j=0;j<w-145;j+=160){
 let u=x+j;glass(u+3,-105,151,102,30);r(u,-117,160,26,['#2c4c62','#753c39','#335954','#53444a'][j/160%4])
 sign(u+80,-99,['КНИГИ','КОФЕЙНЯ','ЦВЕТЫ','МАРКЕТ'][j/160%4],13,'#f6edce')
 for(let i=0;i<4;i++){r(u+10+i*36,-72,22,3,'#ffe6b9');r(u+11+i*36,-46,18,39,'#27374477')}
 }}
 function doors(x,span){
 r(x-span/2,-139,span,139,'#4a3935')
 glass(x-94,-92,188,91,31)
 for(let i=-3;i<=3;i++)r(x+i*31,-91,4,91,'#bdb5a9')
 r(x-span/2-16,-151,span+32,15,'#394754');r(x-span/2-16,-150,span+32,4,'#d8d4c6')
 r(x-span/2,-137,span,9,'#1c1f2299');sign(x,-110,'В Х О Д',15,'#ffedbb')
 }
 function mall(left,w,hot){if(X(left+w,-22)<-80||X(left,-22)>W/zoom+80)return;
 g.save();g.translate(left,0)
 if(!hot){
 panel(480,-2020,1520,1510,'#c7c8be')
 for(let j=0;j<15;j++){
 let y=-620-j*99;glass(509,y,905,65,49);for(let i=0;i<6;i++)glass(1450+i*89,y,52,63,52)
 r(480,y+73,1520,6,'#685e575c')
 }
 panel(0,-541,w,541,'#ccc6b9');panel(0,-258,w,258,'#bb8e7d')
 for(let x=26;x<w-62;x+=89)for(let y of [-211,-337,-457])glass(x,y,52,59,52)
 for(let x of [15,w-440])glass(x,-506,425,395,54)
 glass(w/2-413,-507,826,130,51)
 panel(0,-553,w,31,'#c6c0b3')
 shops(0,w);doors(w/2,340);doors(467,230);doors(w-467,230)
 for(let j of [-1,1]){r(w/2+j*360-111,-263,222,36,j<0?'#294a72':'#993d3a');sign(w/2+j*360,-237,j<0?'ГАЛЕРЕЯ':'ЭЛЕКТРОНИКА',20,'#fff3d6')}
 r(w/2-387,-620,774,69,"#e2dbcc");sign(w/2,-560,'ЧЕРЁМУШКИ',77,'#8e3037')
 }else{
 panel(0,-429,w,429,'#c0673a');shops(0,w)
 for(let j=0;j<8;j++){let u=j*224;for(let y of [-377,-257])glass(u+12,y,196,73,49)}
 for(let j=0;j<=8;j++){
 let x=j*224;r(x-12,-417,25,416,'#6c39265e');panel(x-17,-444,17,444,'#e79f31')
 }
 for(let j of [325,w-325]){
 panel(j-61,-458,122,458,'#e4a342')
 for(let k of [0,1]){g.beginPath();g.arc(j,-379+100*k,23,0,7);g.fillStyle='#384455';g.fill();r(j-1,-402+k*100,2,46,'#aaa89c')}
 }
 doors(w/2,302);r(0,-437,w,9,'#824234')
 sign(w/2,-449,'ПАНОРАМА',69,'#b03339');sign(w/2,-157,'ТОРГОВЫЙ    ЦЕНТР',22,'#fff2da')
 }
 g.restore()
 }
 mall(-edge-2560,2560,false);mall(edge,1792,true)
 g.restore()
 slab(-4368,-22,7980,6,Z,'#969697',7)
 slab(-2624,-16,5248,3,Z,'#848386',5)
 level(-edge,-21,-Z*c)
 r(0,0,3616,236*s,'#747578')
 for(let j=0;j<3616;j+=184)r(j,55*s,2,102*s,'#ded9bf')
 for(let j=0;j<3616;j+=105)r(j,194*s,48,3*s,'#ded9bf')
 for(let i=0;i<6;i++){
 let x=[-1710,-982,-430,488,1040,1720][i],y=-17.7
 let col=['#e0dbce','#476780','#a5453d','#c4c7c5','#465059','#e0aa47'][i]
 level(x,y,-Z*c);r(-75,-32*s,150,68*s,'#19192660')
 box(x,y,Z+7,138,53,21,col);box(x-4,y,Z+28,79,49,18,col)
 plane(x,y+.85)
 for(let u of [-46,43]){for(let [radius,t] of [[11,'#212329'],[6,'#aeaeb0'],[2,'#4b5054']]){g.beginPath();g.arc(u,-(Z+11)*c,radius,0,7);g.fillStyle=t;g.fill()}}
 for(let u of [-41,-4])r(u,-(Z+43)*c,34,13*c,'#273948')
 r(59,-(Z+24)*c,9,5,'#fff3bb');r(-69,-(Z+24)*c,6,5,'#ef6659')
 }
 }
  function forecourt(){
 const Z=207.36
 level(0,-22,-Z*c)
 r(-5100,0,2476,(road?16:19)*32*s,'#bbb4a7');r(2624,0,2476,(road?16:19)*32*s,'#bbb4a7');r(-2625,288*s,5250,95*s,'#bbb4a7')
 for(let side of [-1,1]){
 let start=side<0?-4864:2624
 for(let i=0;i<70;i++){
 const x=start+32*i
 if(outside(x+16,-14,16,10))continue
 if(zoom<.16)continue;for(let j=0;j<(road?32:38);j++){
 const y=j*16*s
 r(x,y,32,16*s,['#b4b0a7','#bcb7ae','#c0bcb3','#bab4aa'][(i*7+j*3+i*j)%4])
 r(x,y,.62,16*s,'#9e978e');r(x,y,32,.56,'#918b835e')
 }
 }
 }
 for(let [sign,v,axis] of ends){
 if(outside(axis*32,-10,770,6))continue;level(axis*32,-12,-Z*c)
 r(-711,1,1422,8*s,'#8f8274');r(-711,10*s,1422,3*s,'#e1d5bc')
 r(-737,138*s,1474,10*s,'#caa86b')
 for(let q of [-1,1]){
 let x=axis*32+q*627
 level(x,-12,-Z*c);r(-9,0,18,146*s,'#d1b278')
 for(let j=-7;j<9;j+=4)r(j,0,.8,146*s,'#947b53')
 }
 for(let k of [-1,1]){
 const x=axis*32+k*242
 box(x,-9.8,Z,200,59,8,'#91887a');box(x,-9.8,Z+8,191,51,2,'#687448')
 for(let j=0;j<16;j++){let v=10+(j*5%9);box(x-88+j*11.6,-9.8,Z+10,12,36,v,['#687d44','#54673b','#788b52'][j%3])}
 }
 for(let k of [-1,1]){
 let x=axis*32+k*110
 box(x,-9,Z,5,6,103,'#454c51')
 box(x,-9,Z+103,23,7,4,'#333b41');box(x,-9,Z+101,21,6,2,'#fff0bc')
 }
 }
 }

  if(above&&opts.city)district();if(above){
 if(!opts.city){plane(0,-22);r(-7600,-207.36*c-4500,15200,4500,'#b9d0de')
 for(let j=-8;j<8;j++)g.drawImage(images.street,0,0,2172,665,j*656,-207.36*c-200,656,201)}
 forecourt()}
 if(above){
 slab(-162.5*32,16,325*32,13,207.36,'#b8b1a5',10)
 level(-126*32,16,-207.36*c)
 r(0,4*32*s,249*32,7*s,'#d6b06b')
 r(0,11.6*32*s,249*32,3*s,'#857f77')
 }
 // Forecourt and sidewalk already form the continuous ground plane.
 if(below&&!tier&&opts.soil){
 // DESIGN: retained core between the two tube sections, behind the tunnel walls
 for(const sg of [-1,1])for(let j=82;j<162;j+=16){
  const x=32*(sg<0?-j-16:j)
  if(outside(x+256,5,256,6))continue
  level(x,0,-100*c);r(0,0,513,320*s+.5,'#433931')
  plane(x,10);g.drawImage(images.soil,0,0,2172,420,0,-100*c,513,146*c)
  r(0,-100*c,513,146*c,'#211d20aa')
 }
 }











 if(below)tunnels(-3)
 if(below&&opts.exits){if(idx===0&&!(walking&&route.y>5))nearEntrances();entrances()}
 if(below)for(let x=-2624;x<2624;x+=512){
 let w=Math.min(512,2624-x)
 if(outside(x+w/2,5,w/2,8))continue
 if(opts.soil){
 for(let [z,y,hh] of [[-207.36*c,-3,79.36*c],[37*c,13,103]]){
 plane(x,y);g.drawImage(images.soil,0,0,2172,420,0,z,w+.2,hh);r(0,z,w+.2,hh,'#120f1477');r(0,z+1,w,4,'#4e4c48')
 }}

 plane(x,-3);g.drawImage(images.room3,0,42,w,102,0,-top,w+.35,top+1)
 if(modern){
 const a=0,len=w+.25
 const wallColor=g.createLinearGradient(0,-top,0,0)
 wallColor.addColorStop(0,'#edd19b');wallColor.addColorStop(.8,'#ccaa71');wallColor.addColorStop(1,'#9a7248')
 r(a,-top,len,top,wallColor)
 for(let h of [30,45])r(a,-top+h*c,len,5.5*c,'#402429')
 r(a,-30*c,len,30*c,'#17171d')
 if(zoom>.45){
 for(let j=(4.25-(x+2624)%4.25)%4.25;j<w;j+=4.25)r(j,-top,.32,top,'#35211375')
 for(let j=2;j<128;j+=4.25)r(a,-top+j*c,len,.32,'#37251775')
 }
 }
 r(0,-top-10*c,w+.5,10*c,'#716b60');r(0,-top-10*c,w,1.5,'#aca28d');r(0,-top,w,4,'#665c50');r(0,-top,w,1.7,'#fff3cd');r(0,0,w,37*c,'#302d30')
 const glow=g.createLinearGradient(0,-top,0,-top+45);glow.addColorStop(0,'#ffedc0a8');glow.addColorStop(1,'#ffefd000');r(0,-top,w,45,glow)
 track(x,w,-3)
 }
 function track(x,w,y,lo=0,hi=w,deck=level){
 deck(x,y,36*c);r(0,0,w+.25,96*s,'#25262a')
 for(let j=lo;j<hi;j+=16)r(j,0,8,94*s,'#51453c')
 for(let k of [24,72]){
 r(0,k*s,w,Math.max(1.2,4*s),'#aea48e')
 r(0,k*s,w,.7,'#e5d9bb')
 }
 }
 // DESIGN. Two open longitudinal sections continue underneath the concourses.
 function tunnels(y){
 for(let side of [-1,1]){
 // Transform each chord in world space, shared by both tracks.
 const span=zoom<.18?48:12
 for(let d=0;d<1000;d+=span){
 const len=Math.min(span,1000-d),edge=side*(82+d)*32,end=edge+side*len*32
 const x=Math.min(edge,end),w=len*32
 const [b0,h0]=alignment9(x/32),[b1,h1]=alignment9((x+w)/32)
 const ax=C-S*(b1-b0)/len,ay=s*T+(s*C*(b1-b0)-c*(h1-h0))/len
 const px=X(x,y+b0),py=Y(x,y+b0)-32*c*h0
 if(px+ax*w+Math.abs(S)*96+15<0||px>W/zoom+Math.abs(S)*96+15)continue
 const plane=(_,v)=>tr(2*ax,2*ay,0,2,2*(px-S*(v-y)*32),2*(py+s*C*(v-y)*32))
 const level=(_,v,z)=>tr(2*ax,2*ay,-2*S/(s||1),2*C,2*(px-S*(v-y)*32),2*(py+s*C*(v-y)*32+z))
 if(y===10&&d>=80&&opts.soil&&!tier){
 level(x,0,-100*c);r(0,0,w+.5,320*s+.5,'#433931')
 }
 const lo=0,left=0,from=0,hi=w,right=w,to=w
 const phase=Math.floor(d/12), zone=Math.floor((d+6)/120)
 const concrete=(zone+(side<0?2:0))%4===2
 plane(x,y)
 const dark=g.createLinearGradient(edge-x,0,edge-x+side*256,0)
 dark.addColorStop(0,'#373334');dark.addColorStop(.24,'#313639');dark.addColorStop(1,'#29252a')
 r(-.25,-100*c,w+.5,137*c,concrete?'#756d61':d===0?dark:['#302d31','#383439','#34343a','#29252a'][zone%4])
 r(0,-107*c,w,8*c,'#867c6c')
 for(let z of [-46,-37,-28])r(0,z*c,w,2*c,'#171e23')
 for(let j=from;j<to;j+=128){
 const u=side>0?j:w-j
 r(u-3,-100*c,6,137*c,'#24272b')
 r(u-2,-99*c,1.5,131*c,'#83765e')
 if(zoom<=.24&&j%384===0){r(u+side*40-14,-84*c,28,4*c,'#f9d895')
 const light=g.createLinearGradient(0,-80*c,0,0);light.addColorStop(0,'#f3b86444');light.addColorStop(1,'#ffc97500')
 r(u+side*40-25,-80*c,50,80*c,light)}
 }
 // Detail follows the block range. Anchor all joints to the original wall.
 if(zoom>.24){
 const shade=g.createLinearGradient(0,-100*c,0,37*c)
 ;['#080913cf','#a7856f30','#25222b9e','#080a10de','#9571563d'].forEach((v,i)=>shade.addColorStop(i/4,v))
 r(0,-100*c,w,137*c,shade)
 for(let j=left;j<right;j+=32){
  r(j,-100*c,1.6,136*c,'#0c0d14bb');r(j+1.8,-100*c,1,136*c,'#d5c5aa44')
 }
 // Batch the flanges and bolt heads by material.
 if(!eco&&zoom>.68&&!concrete){
 const start=Math.max(left,Math.floor(lo/32)*32),stop=Math.min(right,hi)
 for(const [col,dy,h] of [['#0b0b10',0,2],['#968778',2,.76],['#17151a',4,2.6],['#ac967b',4,.65]]){
 g.beginPath()
 for(let j=start;j<stop;j+=32){
 for(let z of [-98,-81,-64,-47,-30,-13,4,21]){
 const a=j
 if(dy===4){for(let t of [4,25])g.rect(a+t,(z+dy)*c,2.4,h*c)}
 else g.rect(a,(z+dy)*c,32,h*c)
 }
 if(dy<4)g.rect(j+dy,-99*c,dy?1:2,134*c)
 }
 g.fillStyle=col;g.fill()
 }
 }
 for(let j=left;j<right;j+=16){
   r(j,-53*c,2.6,62*c,'#100f14')
   r(j+.2,-53*c,.8,62*c,'#837467')
 }
 for(let [i,z] of [-48,-44,-39,-35,-27,-23,-19,-14,-10,-6,3,16].entries()){
  if(zoom<.58&&i%2)continue
  r(0,z*c,w,i==11?6:2.8,'#100e12')
  r(0,z*c,w,i==11?1.7:.7,i%3?'#6f5c52':'#998676')
 }
 if(!eco&&zoom>.78){
 // Cable bundles dip between hangers.
 for(const [z,width,color] of [[-55,2.8,'#a28d78'],[-51,1.7,'#73665e'],[-34,2,'#ae8161'],[-17,2.2,'#827368'],[6,3,'#675951']]){
 g.beginPath()
 for(let j=Math.floor(lo/32)*32;j<hi;j+=32){
 g.moveTo(j,z*c);g.quadraticCurveTo(j+16,(z+4+(j%96)/25)*c,j+32,z*c)
 }
 g.lineWidth=width;g.strokeStyle='#09090e';g.stroke()
 g.lineWidth=.67;g.strokeStyle=color;g.stroke()
 }
 for(let j=Math.floor(lo/64)*64;j<hi;j+=64){
 r(j,-56*c,2,70*c,'#242126');r(j,-56*c,.75,70*c,'#917f72')
 for(let z of [-54,-33,-16,6,15]){
 r(j-1,z*c,4,2,'#a6957e');r(j-1,z*c+2,4,1,'#0a0a0e')
 }
 }
 }
 for(let j=from;j<to;j+=128){
  const u=side>0?j:w-j
  if(j%384===0&&j+128<=w){
    const at=u+side*88
    const cool=concrete||(phase*7+(side<0?3:0))%11<4
    if(zoom>.6&&(phase*7+side+3)%9<3){
     const v=at+side*38
     r(v-9,-39*c,20,39*c,'#09090c')
     r(v-10,-41*c,18,36*c,'#585856')
     r(v-9,-40*c,15,33*c,'#96968c')
     for(let k=0;k<4;k++)r(v-7,(-37+k*2)*c,10,.8,'#323236')
     r(v-7,-23*c,4,3,'#9b3b28')
     for(let t of [-6,-2,2])r(v+t,-5*c,1.7,19*c,'#15141b')
    }
    let halo=g.createRadialGradient(at,-60*c,0,at,-60*c,91)
    halo.addColorStop(0,'#ffffeec9');halo.addColorStop(.24,cool?'#b8daff66':'#ffe9b568');halo.addColorStop(1,'#e97e2500')
    r(at-92,-100*c,184,135*c,halo)
    r(at-12,-63*c,24,5,'#141418');r(at-10,-62*c,20,2.8,'#fffbe2')
  }
 }
 }
 if(d&&d%60===0&&zoom>.42){
 plane(x,y)
 const m=side>0?195:w-195
 r(m-14,-81*c,28,15*c,'#191c20');r(m-13,-80*c,26,13*c,'#e0dacc')
 g.save();g.font='bold 9px monospace';g.textAlign='center';g.fillStyle='#242127';g.fillText(String(d+6),m,-70*c,23);g.restore()
 }
 track(x,w,y,left,right,level)
 if(zoom>.48){
 level(x,y,36*c)
 r(0,43*s,w,11*s,'#111216');r(0,44*s,w,1,'#69625a')
 r(0,9*s,w,5*s,'#211f20');r(0,9*s,w,1,'#bdab94')
 if(!eco&&zoom>.95){
 for(let j=Math.floor(lo/16)*16;j<hi;j+=16){
 for(let k of [24,72]){
 r(j,(k-4)*s,7,4*s,'#15151a');r(j,(k+4)*s,7,4*s,'#141418')
 r(j+2,(k-3)*s,2,1,'#978677')
 }
 }
 }
 for(let j=from;j<to&&j+128<=w;j+=384){
 const at=(side>0?j:w-j)+side*88
 const pool=g.createLinearGradient(at-75,0,at+75,0)
 pool.addColorStop(0,'#ffd59300');pool.addColorStop(.5,(concrete||(phase*7+(side<0?3:0))%11<4)?'#accfff30':'#ffd59338');pool.addColorStop(1,'#ffd59300')
 r(at-75,0,150,96*s,pool)
 for(let k of [24,72])r(at-18,k*s,36,1,'#fff8dd')
 }
 }
 plane(x,y+3);r(0,36*c,w,13*c,'#4b4642')
 if(y===10&&opts.soil){
 for(let j=left;j<right;j+=512){
 let l=Math.min(w-j,512)
 g.drawImage(images.soil,0,0,2172,420,j,49*c,l+.2,103-12*c)
 r(j,49*c,l+.2,103-12*c,'#120f1477')
 }
 }
 level(x,y,-100*c);r(0,0,w,96*s,idx===2?'#3b393835':'#3b3938')
 r(0,88*s,w,8*s,'#948576');plane(x,y+3);r(0,-100*c,w,6*c,'#877968')
 for(let j=from;j<to;j+=128){
 let u=edge+side*j
 if(idx===0)continue
 tr(-2*S,2*s*C,0,2,2*(px+ax*(u-x)),2*(py+ay*(u-x)))
 g.beginPath();g.moveTo(0,12*c);g.lineTo(0,-65*c);g.quadraticCurveTo(0,-100*c,36,-100*c);g.lineTo(60,-100*c);g.quadraticCurveTo(96,-100*c,96,-65*c);g.lineTo(96,-42*c)
 g.strokeStyle=d+j?(concrete?'#877f73':'#332f30'):'#ac9b80';g.lineWidth=d+j?(concrete?6:4):9;g.stroke()
 if(zoom>.48){g.lineWidth=1.45;g.strokeStyle='#a99c89';g.stroke()}
 }
 }
 }
 }
 function destinations8(){
 for(const side of [-1,1]){
 const x=side*limit8*32
 if(outside(x+side*384,5,384,9))continue
 const a=side<0?x-768:x
 plane(a,-3)
 r(0,-128*c,768,164*c,'#b4aea0');r(0,-12*c,768,48*c,'#48464a')
 r(0,-91*c,768,24*c,'#23333d');r(0,-67*c,768,3*c,'#ec812e')
 track(a,768,-3);track(a,768,10)
 level(a,0,0);r(0,0,768,320*s,'#827d78')
 for(let v of [0,305])r(0,v*s,768,15*s,'#dfd7c5')
 for(let j=0;j<768;j+=32)r(j,0,1,320*s,'#48413e55')
 plane(a,10);r(0,0,768,36*c,'#413c38')
 plane(a,13);r(0,36*c,768,13*c,'#4b4642')
 if(opts.soil)for(let j of [0,384]){
 g.drawImage(images.soil,0,0,2172,420,j,49*c,384.2,103-12*c)
 r(j,49*c,384.2,103-12*c,'#120f1477')
 }
 for(let k of [92,348,604]){
 plane(x+side*k,-3);g.save();g.scale(1,c)
 g.font='bold 13px Arial';g.textAlign='center';g.fillStyle='#fff8e9';g.fillText(station8(side).toUpperCase(),0,-74,165);g.restore()
 }
 for(const yy of [2.6,7.4])for(let j=704;j>=192;j-=128){
 const p=x+j*side
 level(p,yy,0);r(-9,-8*s,28,19*s,'#32291f66')
 plane(p,yy+.25);r(-8,-124*c,16,124*c,side>0?'#c4bca9':'#b3b7b7')
 r(-8,-124*c,2,124*c,'#eee5d4');r(6,-124*c,2,124*c,'#7d7873')
 for(let z=24;z<124;z+=25)r(-8,-z*c,16,.8,'#837d76')
 }
 plane(x+side*68,8)
 r(-68,-98*c,136,23*c,'#142432');r(-68,-98*c,136,3*c,'#ff8d31')
 g.save();g.scale(1,c);g.font='bold 11px Arial';g.textAlign='center';g.fillStyle='#f8edd9';g.fillText(station8(side),0,-81,128);g.restore()
 for(let t of [-60,60])r(t,-75*c,2,75*c,'#b4ada3')
 }
 }
 function endDetails(){
 if(zoom<.22)return
 for(const side of [-1,1]){
 const edge=side*2624
 if(outside(edge,10,135,4))continue
 g.save();plane(edge,10);g.scale(side,c)
 // Short dark transition under the concrete lintel.
 const wash=g.createLinearGradient(0,0,63,0)
 wash.addColorStop(0,'#070810e6');wash.addColorStop(1,'#09080c00')
 r(0,-100,63,135,wash)
 r(-7,-126,21,156,'#454348');r(-6,-125,9,155,'#928c80');r(-6,-125,2,155,'#c1bba9')
 r(-19,-130,66,18,'#777269');r(-19,-130,66,2,'#b4ad9e')
 r(-19,-115,66,6,'#343034')
 // Steel ribs and cable hangers behind the signal.
 for(let i=0;i<5;i++){
 const x=12+i*14
 r(x,-104,4,123,'#17161a');r(x,-104,.85,123,'#807871')
 for(let j=-99;j<14;j+=12){
 r(x,j,5,1,'#595452');r(x+1,j+2,1.2,1.2,'#ad9984')
 }
 }
 for(let j=0;j<6;j++){
 g.beginPath();g.moveTo(9,-103+j*2.8);g.quadraticCurveTo(50,-104+j*3,51+j*3,-67)
 g.lineWidth=2.6;g.strokeStyle='#100f13';g.stroke()
 g.lineWidth=.58;g.strokeStyle='#796a61';g.stroke()
 }
 pathGate()
 function pathGate(){
 g.beginPath();g.moveTo(4,-112);g.lineTo(53,-112);g.lineTo(53,-99);g.quadraticCurveTo(19,-99,14,-77);g.lineTo(4,-77);g.fillStyle='#514e4b';g.fill()
 }
 for(let z of [-78,-74,-69,-65]){
 g.beginPath();g.moveTo(8,z);g.bezierCurveTo(26,z,16,z+30,68,z+30)
 g.lineWidth=3;g.strokeStyle='#0c0d10';g.stroke();g.lineWidth=.7;g.strokeStyle='#87766a';g.stroke()
 }
 r(67,-57,2,62,"#151318");r(23,-65,3,96,'#14151b');r(22,-65,1,96,'#6c6765')
 r(19,-67,11,26,'#08090e')
 const red=g.createRadialGradient(24,-61,0,24,-61,14);red.addColorStop(0,'#ff4938bb');red.addColorStop(1,'#fb101000')
 r(10,-75,28,28,red);r(22,-63,4,4,'#ff4839');r(23,-62,2,2,'#ffe3ab')
 for(let k=0;k<3;k++)r(-41+k*16,-28,1.6,29,'#eee5ca')
 for(let z of [-28,-15])r(-41,z,34,1.5,'#ddd8c8')
 r(-16,-81,3,79,'#58544d');r(-32,-81,20,21,'#222128');r(-30,-79,16,17,'#8e907d')
 r(-30,-75,16,4,'#bda666');r(-30,-69,16,2,'#57483b')
 r(-27,-58,14,10,'#151921');r(-26,-57,12,7,'#81a5a8')
 r(19,-43,13,6,'#e1dece')
 g.save();g.scale(side,1);g.font='bold 5px monospace';g.textAlign='center';g.fillStyle='#19191a';g.fillText('334',side*25,-38,11);g.restore()
 for(let j=0;j<8;j++)r(-10,-96+j*4,4,4,j%2?'#211e20':'#eee3cf')
 g.restore()
 tr(-2*S,2*s*C,0,2,2*X(edge,10),2*Y(edge,10))
 r(0,-138*c,96,10*c,'#514e4b');r(0,-138*c,96,1.5*c,'#a39f94')
 plane(edge,12.7)
 r(-42,-138*c,84,4*c,'#555352')
 r(-44,-127*c,88,18*c,'#56534e');r(-43,-126*c,86,16*c,'#0b0b10')
 r(-42,-125*c,84,.7,'#aaa38f')
 const t=16*3600+49*60+35+Math.floor(boardMs/1000)
 const two=n=>String(Math.floor(n)%60).padStart(2,'0')
 // Interval from the last departure on this side.
 const elapsed=Math.floor(service(boardMs,side>0).elapsed)
 const v=two((t/3600)%24)+':'+two(t/60)+':'+two(t)+' '+Math.floor(elapsed/60)%100+'.'+two(elapsed)
 g.save();g.scale(1,c)
 for(const x of [-36,35])r(x,-135,1.5,9,'#555352')
 r(-42,-124,84,13,'#160f11')
 r(7,-124,1,13,'#413637')
 const seg=[[1,0,3,1],[4,1,1,3],[4,5,1,3],[1,8,3,1],[0,5,1,3],[0,1,1,3],[1,4,3,1]]
 let x=-40
 for(const ch of v){
 if(ch===' ')x=13
 else if(ch===':'||ch==='.'){
 if(ch===':')r(x,-120,1.3,1.3,'#ff753b')
 r(x,-115,1.3,1.3,'#ff753b');x+=3
 }else{
 let mask=[63,6,91,79,102,109,125,7,127,111][+ch]
 seg.forEach(([a,b,w,h],i)=>{
 if(mask&(1<<i)){r(x+a-.6,-122.6+b,w+1.2,h+1.2,'#ff411834');r(x+a,-122+b,w,h,'#ff8746')}
 })
 x+=6.5
 }
 }
 g.restore()
 }
 }
 function openMouth(){
 for(let sign of [-1,1]){
 let left=sign<0?-94.48*32:2624,w=12.48*32
 if(outside(left+w/2,11.5,w/2,1.5))continue
 plane(left,10)
 r(0,22*c,w,15*c,'#393237')
 r(0,26*c,w,2*c,'#977453')
 track(left,w,10)
 plane(left,13);r(0,36*c,w,13*c,'#4b4642')
 for(let j=0;j<4;j++){
 let u=sign*(2624+j*128)
 tr(-2*S,2*s*C,0,2,2*X(u,10),2*Y(u,10))
 let h=(idx===2?92:idx===1?62:29)*c
 g.beginPath();g.moveTo(0,33*c);g.lineTo(0,-h*.52);g.quadraticCurveTo(0,-h,39,-h);g.lineTo(58,-h);g.quadraticCurveTo(96,-h,96,-h*.6)
 g.lineWidth=j?4:8;g.strokeStyle=j?'#70675b':'#bcac94';g.stroke()
 }
 }
 }
 function deck(){
 for(let x=-2624;x<2624;x+=512){
 const w=Math.min(512,2624-x)
 if(outside(x+w/2,5,w/2,8))continue
 level(x,0,0);r(0,0,w+.5,320*s+.5,'#b5ab99')
 g.drawImage(images.room3,0,144,w,34,0,0,w+.5,320*s+.5)
 r(0,0,w+.3,320*s,'#35404d55')
 r(0,138*s,w+.3,44*s,'#936d5d99')
 for(let k of [0,295])r(0,k*s,w+.3,25*s,'#bcb4a7')
 for(let k of [21,296])r(0,k*s,w,3*s,'#e2dbc9')
 for(let k=0;k<w;k+=32)r(k,0,.55,320*s,'#332f322a')
 for(let k=24;k<296;k+=32)r(0,k*s,w,.55,'#2d282822')
 for(let k=56;k<w-10;k+=128){
 r(k,128*s,9,7*s,'#413f3b')
 for(let h=1;h<9;h+=2)r(k+h,128*s,.65,7*s,'#948e84')
 }
 if(zoom>.32){
 for(let u=0;u<w;u+=64){
 let shine=g.createLinearGradient(u,0,u+64,0)
 ;['#19121a0a','#fff7e511','#fffced19','#fff6de11','#19121a0a'].forEach((cl,i)=>shine.addColorStop(i/4,cl))
 r(u,0,64,320*s,shine)
 }
 }
 plane(x,10);r(0,0,w+.5,37*c,'#4a4643');r(0,0,w,3*c,'#beb19b')
 for(let j=0;j<w;j+=32)r(j,4,.6,31*c,'#11151c88')
 track(x,w,10)
 }
 }
 function town(streetOnly=false,skipStreet=false,row=-16){
 const Z=207.36
 function shadow(x,y,w,d){
 level(x,y,-Z*c);g.fillStyle='#342e2645';g.beginPath();g.ellipse(0,0,w,d*s,0,0,7);g.fill()
 }
 function walk(x,y,i){
 if(!opts.people||ends.some(([,,k])=>Math.abs(k*32-x)<door*32&&y<-12))return
 shadow(x,y,13,6)
 tr(2,0,0,2,2*X(x,y),2*(Y(x,y)-Z*c));g.drawImage(sprites[i%13],64,0,64,56,-32,-56,64,56)
 }
 function lamp(x,y){
 shadow(x,y,9,8)
 for(let [z,w,h,t] of [[0,7,12,'#35414a'],[12,3,109,'#45535c'],[121,24,3,'#2d373b'],[118,20,3,'#f8f0d3']])box(x,y,Z+z,w,5,h,t)
 }
 function seat(x,y){
 shadow(x,y,47,12)
 for(let a of [-35,35]){box(x+a,y,Z,3,13,14,'#404649');box(x+a,y-.2,Z+12,3,3,17,'#353739')}
 for(let j=0;j<3;j++){box(x,y-.21,Z+18+j*4,86,2,3,'#a96a41');box(x,y-.1+j*.15,Z+14,86,4,2,'#be8050')}
 box(x+59,y,Z,13,13,21,'#495257');box(x+59,y,Z+21,15,15,2,'#6d7779');box(x+59,y,Z+23,11,11,.4,'#222d31')
 }
 function pot(x,y){
 shadow(x,y,32,12)
 box(x,y,Z,53,19,12,'#83796b');box(x,y,Z+12,55,21,2,'#bbafa0');box(x,y,Z+14,51,17,1,'#604f3d')
 plane(x,y+.2)
 for(let j=0;j<78;j++){
 let u=(j*23%49)-25,h=13+(j*7%11)
 r(u,-(Z+h)*c,3,6,['#445b38','#638243','#7c994e','#52643d'][j%4])
 if(j%3===0)r(u,-(Z+h+1)*c,2.5,2.5,['#ffb151','#ca5d50','#fff5cf','#e78065'][j%4])
 }}
 function tree(x,y,w){
 level(x,y,-Z*c);r(-22,-21*s,44,42*s,'#776d60');r(-20,-19*s,40,38*s,'#544737')
 for(let i=-16;i<=16;i+=4)r(i,-18*s,1,36*s,'#242f2e88')
 shadow(x+8,y,40,14)
 tr(2,0,0,2,2*X(x,y),2*(Y(x,y)-Z*c));g.drawImage(images.birch,-w*.47,-w*1.44,w,w*1.45)
 }
 function stop(x,y){
 shadow(x,y+.3,74,23)
 plane(x,y);r(-67,-(Z+79)*c,134,78*c,'#9acee06e')
 for(let j of [-67,-19,28,67])box(x+j,y,Z,3,4,79,'#344650')
 box(x,y+.4,Z+79,144,41,4,'#34454a')
 box(x,y+1,Z+74,144,2,6,'#3786ad')
 plane(x,y+.1);r(31,-(Z+67)*c,32,49*c,'#f5eee0');r(32,-(Z+65)*c,30,7,'#356689')
 for(let j=0;j<6;j++){r(35,-(Z+54-5*j)*c,6,3,j%2?'#dd7140':'#387d87');r(44,-(Z+54-5*j)*c,15,1.2,'#687773')}
 plaque(x-12,y+.1,Z+59,'Новые Черёмушки','#fff6de')
 for(let a of [-50,10])box(x+a,y+.42,Z,3,12,14,'#36404a')
 box(x-20,y+.42,Z+14,72,12,3,'#b1794b')
 }
 function backdrop(x,y,w,j){
 plane(x,y);g.save();if(j%2){g.translate(w,0);g.scale(-1,1)}
 g.drawImage(images.street,0,0,2172,665,0,-Z*c-194,w+.3,195)
 let grad=g.createLinearGradient(0,-Z*c-195,0,-Z*c-125);grad.addColorStop(0,'#aec4d1');grad.addColorStop(1,'#aec4d100');r(0,-Z*c-195,w+.4,71,grad)
 let air=g.createLinearGradient(0,-Z*c-194,0,-Z*c-330);air.addColorStop(0,'#aec4d1');air.addColorStop(1,'#aec4d100');r(0,-Z*c-330,w+.4,136,air)
 g.restore()
 }
 if(!skipStreet){for(let j=-4;j<4;j++){
 let x=j*656;if(outside(x+328,-8,328,6))continue
 
 slab(x,-13,656,road?7:10,Z,'#afa89e',6)
 level(x,-13,-Z*c)
 for(let k=0;k<(road?14:20);k++)for(let i=0;i<21;i++){
 let u=i*32+(k%2?0:-16),v=k*16*s
 r(Math.max(0,u),v,Math.min(656,u+32)-Math.max(0,u),16*s,['#bcb5ac','#b9b2a8','#c2bbb2','#c7bfb4'][(i*13+k*7+i*k)%4]);r(Math.max(0,u),v,.55,16*s,'#938d84')
 }
 for(let k=0;k<(road?14:20);k++)r(0,k*16*s,656,.4,'#968f87')
 g.save();if(road)g.translate(0,-96*s);r(0,263*s,656,12*s,'#d1b47b');for(let t=265;t<=273;t+=3)r(0,t*s,656,.48,'#8d70494d')
 r(0,310*s,656,10*s,'#938f87');r(0,311*s,656,.9,'#eee3cd');g.restore()
 }
 for(let j=-3;j<=3;j++){
 if(road&&Math.abs(j)===2)continue;let x=j*728;if(outside(x,-8,410,5))continue
 for(let [t,w] of [[x-222,148+13*(j%3)],[x+295,122]]){
 if(ends.every(([,,k])=>Math.abs(k*32-t)>door*32+w/2))tree(t,-11.1,w)
 }
 lamp(x+181,-10.5)
 if(j%2===0)seat(x+64,-9.7);else stop(x+35,-10.65)
 pot(x-111,-9.6)
 walk(x+142,-8.4,(j+4)*2);walk(x-45,-7.3,8);walk(x-261,-7.1,5)
 if(j%2===0)walk(x+224,-8.5,10)
 for(let i=-3;i<4;i++){
 let u=x+i*102;shadow(u,road?-6.32:-3.7,6,5)
 box(u,road?-6.32:-3.7,Z,4,4,22,'#495359');box(u,road?-6.32:-3.7,Z+18,4.4,4.4,2,'#e8d6a1')
 }
 }
 }
 if(streetOnly)return; if(opts.exits)for(let y of [row])for(let [sign,v,axis] of ends)for(let q of [-1,1]){
 const x=(axis+q*(lip+landing/2))*32
 if(outside(x,y+2,(portal.roof-landing/2)*32,2))continue
 const front=y+4, mid=y+2
 const center=(axis+q*(door-portal.roof/2))*32,L=portal.roof*32,lo=center-L/2


 const num=(sign<0?1:3)+(q>0?1:0)+(y===22?4:0)
 if(strictSide&&!tier&&((y===22)!==!!(walking&&route.y>5&&route.sign===sign)))continue
 const end=(axis+q*door)*32
 {
 const top=(axis+q*lip)*32
 if(tier===1){
 level(top,y,-Z*c)
 g.scale(-q,1)
 for(let j=0;j<24;j++){
 const u=j*10.56+(j>=12?57.6:0)
 r(u,0,10.8,128*s,mix('#b9b2a6','#222c32',j/24))
 r(u,0,1.3,128*s,'#3b3935')}
 r(126.72,0,57.6,128*s,'#706e68')
 }
 }
 const start=q<0?end-88:end
 // Tactile paving is flush with the sidewalk.
 {level(start,y+1.64,-Z*c);r(0,0,88,23*s,'#d2ae67')
 for(let i=0;i<88;i+=6)r(i,0,1,23*s,'#ae8848')}
 // The outer portal is perpendicular to the run. Local horizontal axis follows the tread.
 function doors(){
 tr(2*Math.abs(S),-2*Math.sign(S)*s*C,0,2*c,2*X(end,S>0?front:y),2*(Y(end,S>0?front:y)-Z*c))
 const opened=walking&&route.id===num
 if(num===8){
 r(0,-94,128,19,'#55585a')
 r(0,-76,128,3,'#d9d8d0')
 for(const x of [0,117]){r(x,-76,11,76,'#434749');r(x+1,-75,3,74,'#c8d0d4')}
 for(let j=0;j<4;j++){
 const x=11+j*26.5
 if(opened&&(j===1||j===2))continue
 r(x,-73,26.5,73,'#89a7af47');r(x,-73,1.8,73,'#29292b');r(x+1.8,-73,.8,73,'#dadbca')
 r(x+4,-70,1.5,54,'#eaf5fa65')}
 return
 }
 if(!opened)r(0,-94,128,94,'#495358')
 else r(0,-94,128,19,'#495358')
 r(3,-91,122,15,'#203747')
 for(let i=0;i<3;i++){
 if(opened&&i===1)continue;let u=5+i*40
 const glass=g.createLinearGradient(0,-73,0,-3)
 glass.addColorStop(0,'#7994a4');glass.addColorStop(.55,'#bed5db');glass.addColorStop(1,'#617a85')
 r(u,-74,38,74,'#d4d6d0');r(u+2,-72,34,68,glass)
 r(u+4,-71,2,65,'#e5f3ef88');r(u+1,-35,36,3,'#edf1de')
 r(u+29,-40,3,17,'#354148');r(u+29,-40,1,16,'#f2eedd')
 r(u,-5,38,5,'#697171')
 }
 r(1,-94,126,3,'#f6deb0')
 for(let i of [19,59,99])r(i,-83,10,3,'#8ee2c1')
 }
 function side(){
 const glassCut=idx===2&&tier!==1
 g.save()
 if(glassCut)g.globalAlpha=num===8?.17:.27
 {
 plane(lo,y)
 r(0,-(Z+94)*c,L,94*c,'#486273')
 for(let j=0;j<16;j++){
 const u=3+j*29.2
 r(u,-(Z+89)*c,26,77*c,'#96afb9')
 r(u,-(Z+87)*c,26,31*c,'#c3d3d5')
 r(u+2,-(Z+85)*c,2,69*c,'#dceef2')}
 r(0,-(Z+12)*c,L,12*c,'#766f66')
 }
 const closed=(tier===1||all||zoom<=.105)&&!(walking&&num===route.id)
 if(closed||glassCut){
 level(lo,y,-(Z+97)*c)
 r(0,0,L,128*s,'#71828a')
 for(let j=0;j<16;j++){
 r(2+j*29.2,2*s,26.8,124*s,'#9eb6c0')
 r(2+j*29.2,6*s,26.8,51*s,'#b8cbd0')}
 }
 g.restore()
 g.save();if(glassCut)g.globalAlpha=.67
 for(let yy of [y+.08,front-.08])box(center,yy,Z+94,L,6,5,'#3d515d')
 box(center,front-.09,Z+92,L,5,2,'#ffe6b3')
 for(let j=0;j<=4;j++){
 const xx=lo+2+j*(L-4)/4
 box(xx,y+.1,Z,4,4,94,'#475663')
 box(xx,front-.08,Z,4,4,94,'#475663')
 box(xx,mid,Z+94,4,128,4,'#465660')}
 plane(lo,front)
 if(glassCut){
 r(0,-(Z+92)*c,L,92*c,'#96c7dd55')
 const landingStart=q>0?L-landing*32:0
 r(landingStart,-(Z+92)*c,landing*32,92*c,'#819eaecc')
 level(lo+landingStart,y,-(Z+97)*c);r(0,0,landing*32,128*s,'#89a6b4ee');plane(lo,front)
 for(let n=0;n<16;n++)r(n*29.2,-(Z+92)*c,1.5,92*c,'#344f60')
 }
 r(0,-(Z+34)*c,L,34*c,closed?'#82a2bacc':'#91c5d226')
 r(0,-(Z+35)*c,L,2*c,'#4a6167')
 g.restore()
 if(num===8){
 tr(2*Math.abs(S),-2*Math.sign(S)*s*C,0,2*c,2*X(end,S>0?front:y),2*(Y(end,S>0?front:y)-Z*c))
 r(8,-98,112,21,'#b4b4b0')
 g.fillStyle='#242629';g.font='bold 8px Arial';g.textAlign='center';g.fillText('НОВЫЕ ЧЕРЁМУШКИ',64,-82,106)
 plane(lo,front);r(0,-(Z+107)*c,L+28,12*c,'#a9afb1');r(0,-(Z+96)*c,L+28,2,'#47484b')
 plane(end-64,front)
 g.font='bold 9px Arial';g.textAlign='center';g.fillStyle='#37373a';
 for(let j of [0,1,2])slab(end+j*10,y,10,4,Z-j*3.4,'#988e83',4)
 plaque(x,front,Z+112,'Вход 8','#ffe1b1')
 }else plaque(x,front,Z+99,'М   Вход '+num,'#ffe1b1')
 }
 
 if((!walking||route.id!==num)&&q*S<0)walk(end+q*52,mid,q>0?8:5)
 g.save();if(idx===2&&tier!==1)g.globalAlpha=.45;doors();g.restore();side()
 g.globalAlpha=1
 const t=end
 box(t,y+.5,Z+101,3,3,12,'#495256')
 plane(t,y+.5);g.save();g.translate(0,-(Z+112)*c);g.fillStyle='#f13936';g.beginPath()
 for(let [i,k] of [[-19,0],[-15,-1],[-9,-22],[0,-9],[9,-22],[15,-1],[19,0],[19,2],[4,2],[4,0],[7,-1],[5,-9],[0,0],[-5,-9],[-7,-1],[-4,0],[-4,2],[-19,2]])g.lineTo(i,k)
 g.closePath();g.fill();g.restore()
 if((!walking||route.id!==num)&&q*S>0)walk(end+q*52,mid,q>0?8:5)
 }}
  function avenue(){
 const Z=207.36,white='#e8e5d9',L=121*32
 function pavement(){level(0,0,-Z*c);g.scale(32,32*s)}
 function rect(x,y,w,d,cl){r(x,y,w,d,cl)}
 function line(x,y,u,v,width,col){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=width;g.stroke()
 }
 function arrow(x,y,dir){
 g.save();g.translate(x,y);g.scale(dir,1)
 r(-2,-.115,3.1,.23,white);g.fillStyle=white;g.beginPath();g.moveTo(2,0);g.lineTo(.6,-.57);g.lineTo(.9,0);g.lineTo(.6,.57);g.fill();g.restore()
 }
 if(pass===4){
 const fade=tier===1?1:focusSide===2?visibility:1
 if(opts.cars&&fade>0){
 g.save()
 if(opts.exits&&idx===0){
 // Occlude traffic behind the near glass housings at grazing incidence.
 g.resetTransform()
 for(let [,,k] of ends)for(let q of [-1,1]){
 let l=(k+q*(door-portal.roof/2))*32-portal.roof*16,u=l+portal.roof*32
 g.beginPath();g.rect(0,0,el.width,el.height)
 g.moveTo(2*zoom*X(l,26),2*zoom*(Y(l,26)-floorZ*c))
 for(let [a,b,h] of [[u,26,0],[u,26,98],[l,26,98]])
 g.lineTo(2*zoom*X(a,b),2*zoom*(Y(a,b)-(floorZ+h)*c))
 g.closePath();g.clip('evenodd')
 }
 }
 for(let [sg,v,k] of ends){
 const dist=motion*44-22,at=k+sg*dist
 g.globalAlpha=fade*Math.min(1,Math.max(0,(22-Math.abs(dist))/4))
 car(at,sg<0?2:8,sg,'#7fa9c1')
 g.globalAlpha=1
 }g.restore()}
 return
 }
 level(0,-6,-Z*c);r(-5200,0,5200-L,22*32*s,'#626975');r(L,0,5200-L,22*32*s,'#626975')
 for(let xx of [-5200,L]){r(xx,9.6*32*s,5200-L,2.8*32*s,'#789055');for(let u=xx;u<xx+5200-L;u+=192)for(let n of [3.2,6.4,15.6,18.8])r(u,n*32*s,65,4*s,'#e3e0d5')}
 level(0,16,-Z*c);r(-5200,0,10400,4*s,'#d1c6af')
 pavement()
 r(-121,-6,242,22,'#616772')
 for(let side of [-1,1])for(let j=0;j<3;j++){
 const y=axis+side*(3+j*3.2)
 r(-121,y-1.6,242,3.2,['#636975','#696f78','#666c76'][j])
 for(let off of [-1,1])r(-121,y+off*.81-.18,242,.36,'#171b2410')
 if(j!==2)for(let i=-120;i<120;i+=6)r(i,y+side*1.6-.06,2.2,.12,white)
 for(let x of [-102,-65,-26,2,27,65,104])arrow(x+side*(j*1.3),y,side)
 }
 for(let y of [-5.85,15.72])r(-121,y,242,.12,white)
 if(zoom>.55)for(let j=0;j<2800;j++){
 const u=(j*337%24101)/100-120,v=(j*127%2183)/100-6
 if(!outside(u*32,v,4,.2))r(u,v,.085,.04,j%2?'#ffffff15':'#22222d23')
 }
 for(let x of [-45,45]){
 r(x-6,-22,12,40.2,'#666c76')
 for(let j of [-1,1]){
 r(x+j*5.76,-22,.12,15.8,white)
 for(let k=0;k<3;k++)r(x+j*3,-21+k*5,.11,2.3,white)
 }
 r(x-.07,-22,.14,16,white)
 r(x-5.7,-9,5.65,.32,white)
 for(let y of [-6,5.5])r(x-.07,y,.14,10.5,white)
 for(let q of [-1,1]){
 let u=x+q*8.5
 for(let k=0;k<24;k++)r(u-1.55,-5.85+k*.91,3.1,.4,'#e8e7dddc')
 r(x-q*11,q>0?6.4:-6,.37,9.6,white)
 for(let k=0;k<11;k++)r(x-5.8+k*1.06,q>0?16:-8,.5,2,white)
 }
 if(x===45)for(let y of [-5.5,6.6]){
 g.save();g.beginPath();g.rect(x-5.8,y,11.6,8.9);g.clip()
 for(let k=-12;k<16;k+=2.35)for(let q of [-1,1])line(x+k,y,x+k+q*9,y+9,.12,'#f6d054')
 g.restore();g.strokeStyle='#f6d054';g.lineWidth=.17;g.strokeRect(x-5.8,y,11.6,8.9)
 }
 }
 for(let [x,len] of [[-121,65],[-34,68],[56,65]]){
 r(x,3.46,len,3.08,'#e7e5d5');r(x,3.61,len,2.78,'#aba99f');r(x+.25,axis-1.22,len-.5,2.44,'#739050')
 if(zoom>.3)for(let j=0;j<580;j++)r(x+.28+j*71%640/640*(len-.75),3.82+(j*31%223)/100,.17,.115,['#9bae65','#536f42','#839657'][j%3])
 }
 for(let x of [-90,90,-22,22])for(let y of [-5.55,15.55]){
 for(let j=0;j<12;j++)line(x-9+j*1.5,y+(j%2?1:-1)*.33,x-7.5+j*1.5,y+(j%2?-1:1)*.33,.14,'#ffcc48')
 }
 // Density controls the tone of the opaque wearing course.
 r(-121,-6,242,22,'rgba(22,34,49,'+(asphalt*.54)+')')
 function car(Xm,y,q,col,bus=false){
 let x=Xm*32
 if(outside(x,y,190,1.7))return
 let w=bus?348:143,d=bus?78:58
 if(!tier){
  const path=sectionPath()
  g.save();g.resetTransform()
  const gone=[-1,0,1].some(i=>[-1,1].some(j=>{
   const xx=x+i*w/2,yy=y+j*d/64
   return g.isPointInPath(path,X(xx,yy)-ox,Y(xx,yy)-oy-Z*c+1)
  }))
  g.restore();if(gone)return
 }
 level(x,y,-Z*c)
 if(pass===4){
 const shade=g.createLinearGradient(-170,0,170,0)
 for(let [p,a] of [[0,0],[.28,.48],[.72,.48],[1,0]])shade.addColorStop(p,'rgba(73,85,103,'+a+')')
 r(-170,-44*s,340,88*s,shade)
 for(let j=6;j>=1;j--)r(-w/2-2*j,(-d/2-1.6*j)*s,(w+4*j),(d+3.2*j)*s,'rgba(13,25,35,.078)')

 }
 r(-w/2-7,-d*s*.48,w+16,d*s+5,'#16192666')
 box(x,y,Z+7,w,d,bus?85:21,col)
 if(bus){
 box(x,y,Z+92,w-5,d-4,3,'#dfe7e9');box(x-25,y,Z+95,97,51,5,'#a6b3b9')
 plane(x,y+d/64+.01);r(-w/2+3,-(Z+85)*c,w-6,46*c,'#203448')
 for(let j=0;j<9;j++)r(-w/2+8+j*37,-(Z+80)*c,33,31*c,'#507487')
 for(let j of [-115,0,124])r(j-12,-(Z+81)*c,24,71*c,'#1b3245')
 r(-w/2+2,-(Z+37)*c,w-4,4,'#a6e6ff')
 }else{
 box(x-q*5,y,Z+28,64,53,18,col)

 function poly(points,paint){
 g.resetTransform();g.beginPath()
 for(let [i,j,k] of points)g.lineTo(2*zoom*X(x+i*q,y+j/32),2*zoom*(Y(x+i*q,y+j/32)-(Z+k)*c))
 g.closePath();g.fillStyle=paint;g.fill()
 }
 for(let side of [-1,1]){
 let a=side>0?27:-37,b=side>0?52:-56
 poly([[a,-26,46],[a,26,46],[b,28,28],[b,-28,28]],side>0?'#496478':'#344856')
 poly([[a,-26,46],[a,26,46],[a+side*3,26,43],[a+side*3,-26,43]],'#90a5af')
 }
 poly([[-56,28,28],[-37,27,46],[27,27,46],[52,28,28]],col)
 poly([[-51,28,29],[-36,27,44],[-7,27,44],[-7,28,29]],'#25394b')
 poly([[-3,28,29],[-3,27,44],[25,27,44],[46,28,29]],'#304552')
 plane(x,y+.914);r(-67,-(Z+12)*c,134,2,'#11192780')
 r(-52,-(Z+27)*c,104,1,'#fffae6a8')
 for(let f of [-1,1])r(f*22-5,-(Z+24)*c,9,1.5,'#e1d6b3')
 
 }
 plane(x,y+d/64+.025)
 for(let j of [-1,1])for(let [a,t] of [[bus?14:11,'#192026'],[bus?8:6,'#b9bdbe'],[3,'#51575d']]){
 g.fillStyle=t;g.beginPath();g.ellipse(j*w*.308,-(Z+(bus?14:11))*c,a,a*c,0,0,7);g.fill()}
 r(q*w/2-(q>0?11:0),-(Z+24)*c,11,5,'#fff2ba');r(-q*w/2-(q<0?8:0),-(Z+24)*c,8,6,'#dc4d38')
 }
 function light(x,y){
 box(x*32,y,Z,4,4,97,'#424c50')
 box(x*32,y,Z+78,12,10,32,'#1b2930');plane(x*32,y+.17)
 for(let i=0;i<3;i++){g.fillStyle=i===(y<5?0:2)?(i?'#84f0b1':'#ff664a'):'#3c4747';g.beginPath();g.arc(0,-(Z+104-i*10)*c,3.6,0,7);g.fill()}
 }
 for(let x of [-45,45])light(x+10.4,-6.3)
 if(opts.cars){
 for(let [x,y,col,b] of [[68,-4.4,'#318eca',1],[-83,-4.4,'#ded7c7'],[-21,-4.4,'#be5143'],[14,-4.4,'#476783'],[62,-1.2,'#ffc04a'],[-63,-1.2,'#526970'],[6,-1.2,'#e6e2da'],[-9,2,'#384654'],[31,2,'#ae5940'],...((all||zoom<=.105)?[[-115,2,'#869db1']]:[])])car(x,y,-1,col,b)
 }
 for(let x of [-107,-73,-29,0,28,74,108]){
 box(x*32,5,Z,7,7,12,'#5b6463');box(x*32,5,Z+12,3,3,151,'#4b565b')
 box(x*32,5,Z+163,3,108,3,'#4b565b')
 for(let j of [-1,1])box(x*32,5+j*1.6,Z+160,9,27,4,'#deddd5')
 }
 if(opts.cars)for(let [x,y,col,b] of [[-71,8,'#a54139'],[23,8,'#dfdac8'],[-18,8,'#7f9aab'],[-63,11.2,'#ddd0b9'],[9,11.2,'#47555e'],[-4,11.2,'#ecab31'],[67,11.2,'#c6c8bf'],[-74,14.4,'#337fc0',1],[56,14.4,'#bb4637'],[30,14.4,'#647783']])car(x,y,1,col,b)
 for(let x of [-45,45])light(x-10.4,16.35)
 }

 
 if(above)town(true)
 if(above&&opts.exits)town(false,true,-16)
 if(road&&(above||pass===4))avenue()
 if(above)town(false,true,22)
 if(above&&tier===0&&!all){
 for(let x=-5376;x<5376;x+=512){
 if(X(x+256,29)<-512||X(x+256,29)>W/zoom+512)continue
 plane(x,29)
 const t=-floorZ*c
 r(0,t,512.5,7*c,'#666058')
 r(0,t+1,512.5,1.5,'#e8d9b9')
 if(opts.soil){
 g.drawImage(images.soil,0,0,2172,420,0,t+7*c,512.5,26*c)
 r(0,t+7*c,512.5,26*c,'#422c1f55')
 }
 r(0,t+33*c,512.5,7*c,'#514f4a')
 r(0,t+33*c,512.5,1.8*c,'#ac9f85')
 }
 }
 if(pass===4&&!tier)cutCity(g,ox*zoom,oy*zoom)
 if(pass===4&&walking&&opts.people&&opts.exits){
 const pos=sample(route,travelled),up=pos.z>=6.48-1e-6,reach=(pos.x-route.k)*route.q
 $('place').textContent=pos.label
 function actor(upper){
 if(tier&&tier!==(upper?1:2))return
 const x=pos.x*32,y=pos.y,h=pos.z*32
 const px=X(x,y),py=Y(x,y)-h*c
 if(px<-32||px>W/zoom+32||py<-6||py>H/zoom+66)return
 // A street pedestrian cannot stand on an exposed tunnel. Keep walking offscreen.
 if(up&&!tier&&reach>door&&cut){
  g.save();g.resetTransform()
  const clipped=g.isPointInPath(sectionPath(),px-ox,py-oy)
  g.restore()
  if(clipped){
   // Single map marker anchored at the physical foot point; never draw a second actor.
   g.save();g.setTransform(2,0,0,2,px*zoom,py*zoom)
   g.fillStyle='#142633';g.strokeStyle='#edc77f';g.lineWidth=1.2
   g.beginPath();g.moveTo(0,0);g.lineTo(-5,-7);g.lineTo(5,-7);g.closePath();g.fill();g.stroke()
   g.beginPath();g.roundRect(-33,-48,66,41,6);g.fill();g.stroke()
   g.drawImage(sprites[3],0,0,64,56,-15,-46,30,26)
   g.font='bold 10px Arial';g.textAlign='center';g.fillStyle='#ffe1a6'
   g.fillText('Тротуар',0,-10);g.restore();return
  }
 }
 g.save();g.globalAlpha=tier?1:focusSide===(upper?2:1)?visibility:1
 tr(2,0,0,2,2*px,2*py)
 g.fillStyle='#2b201d66';g.beginPath();g.ellipse(0,0,10,2+3*s,0,0,7);g.fill()
 g.strokeStyle='#ffd577';g.lineWidth=1.7;g.stroke()
 let step=Math.floor(travelled/.38)%2
 g.scale((heading*(up?route.q:route.sign))<0?-1:1,1)
 g.drawImage(sprites[3],step*64,0,64,56,-32,-56,64,56)
 g.restore()
 }
 {
 actor(up)

 // Restrict the foreground redraw to the footprint of the moving sprite.
 if(tier!==1&&idx!==2&&pos.z>0){
 const ax=route.k*32,px=pos.x*32,py=Y(px,pos.y)-c*pos.z*32
 g.save();g.resetTransform();g.beginPath()
 g.rect(2*zoom*(X(px,pos.y)-16),2*zoom*(py-58),64*zoom,130*zoom);g.clip()
 g.globalAlpha=tier?1:focusSide===1?visibility:1
 if(pos.z<3.6){
 // The front handrail is a polyline through the actual tread noses.
 rail(route.sign*2624,7.38,route.sign,15,12.48,2.4,0)
 }else if(pos.z>3.6&&reach<=lip){
 rail(ax+route.q*75.2,route.y+1.88,route.q,12,9.72,1.8,115.2)
 }else if(Math.abs(pos.x-route.k)<10&&pos.y===5.625){
 const mid=route.sign*(94.48+ends[route.sign<0?0:1][1]/2)*32
 if(Math.abs(px-mid)<32)for(let j of [6.25,7.5]){
 box(mid,j,115.2,32,11,31,'#72848b');box(mid,j,146.2,32,11,2,'#304652')
 box(mid+route.sign*11,j,148.2,5,8,1,'#86efc1')
 }
 }
 g.restore()
 }
 }

 }
 if(!below)return
  function hallWall(){
 for(let j=-2304;j<=2304;j+=256){
 if(outside(j,-3,152,1))continue
 plane(j,-3)
 g.save();g.scale(1,c);g.textAlign='center'
 if(j%768===0){
 g.font='bold 8.6px Georgia, serif'
 for(let [dy,color] of [[1,'#533d30'],[0,'#b8ad95']]){
 g.fillStyle=color;Array.from('НОВЫЕ ЧЕРЁМУШКИ').forEach((ch,n)=>g.fillText(ch,(n-7)*8.45,-83.6+dy,8))}
 }else if(j%768===256||j%768===-512){
 r(-92,-98,184,19,'#473e39');r(-91,-97,182,17,'#dbe2e3')
 r(-53,-89,138,1,'#bc6935')
 g.fillStyle='#253444';g.font='bold 5px Arial';g.fillText('←  6  Медведково',-72,-87,35)
 g.font='3px Arial';['Медведково','Свиблово','ВДНХ','Алексеевская','Проспект Мира','Китай-город'].forEach((v,i)=>g.fillText(v,-49+22*i,-92,19))
 for(let i=0;i<13;i++){r(-53+i*11,-90,2.6,2.6,'#ad6232');r(-53+i*11+.6,-89.4,1.4,1.4,'#fff')
 if(i%2)r(-55+i*11,-85,7,1,'#73808a')}
 }else{
 let p=g.createLinearGradient(0,-121,0,-8)
 ;['#ecebe1','#a5a5a3','#d9d2be','#817973','#373437'].forEach((v,i)=>p.addColorStop(i/4,v))
 r(-11,-122,22,113,'#554943');r(-10,-121,20,111,p)
 }
 g.restore()
 }
 }
 function ribs(){
 if(!ceiling||zoom<.19)return
 const full=ceiling===2
 const view=full?13:2.05
 const span=(view+3)*32

 const persons=crowd?residents.map(([x,y,h])=>[X(x,y),Y(x,y),h]):[]
 const order=S>0?1:-1
 for(let i=0;i<41;i++){
 const x=-2624+(order>0?i:40-i)*128
 if(outside(x+64,5,74,9))continue
 for(let part of (order>0?[0,64]:[64,0])){
 const u=x+part
 const start=Y(u+32,-3)-132*c,end=Y(u+32,view)-132*c
 const shield=persons.some(([px,py,h])=>{
 const dx=px-X(u+32,-3),dy=py-start
 if(Math.abs(dx)>Math.abs(S)*span+50)return false
 if(s<.001)return dy>=-24&&dy<h+30
 for(const v of [dy,dy-h*.5,dy-h]){
 if(Math.abs(C*dx+T*v/s)<49&&-T*dx+C*v/s>=-15&&-T*dx+C*v/s<span+15)return true
 }
 return false
 })
 g.save()
 const opacity=shield?.13:full?.39:.52
 g.globalAlpha=opacity
 level(u,-3,-137*c)
 let reflect=g.createLinearGradient(0,0,0,span*s||1)
 const cols=full?['#958d80','#fffcf3','#bab5aa','#fffef9','#b4ada2','#fffdf7','#928b80']:['#887f77','#dad6cd','#fffef7','#f8f7ee','#b1aa9f']
 cols.forEach((v,k)=>reflect.addColorStop(k/(cols.length-1),v))
 r(0,0,64.16,span*s,reflect)
 let edge=g.createLinearGradient(0,0,64,0)
 ;['#3b332c70','#332c2412','#fffefe00','#29262210','#40342c4d'].forEach((v,k)=>edge.addColorStop(k/4,v))
 r(0,0,64,span*s,edge)
 if(zoom>.42){
 for(let h of (full?[75,256,437]:[75])){
 r(8,(h-4)*s,47,8*s,'#fffde86b');r(10,h*s,43,2*s,'#fffff9')
 }}
 g.globalAlpha=shield?.18:full?.46:.68
 box(u+4,-3+span/64,127,8,span,11,'#e5e1d8')
 g.restore()
 }
 for(let y of (full?[2.05,7.95]:[2.05])){
 g.save()
 const hide=persons.some(([px,py,h])=>Math.abs(X(x+64,y)-px)<80&&Math.abs(Y(x+64,y)-130*c-py+h/2)<70)
 g.globalAlpha=hide?.16:full?.62:.95
 box(x+64,y,125,128,16,13,'#d3cfc5')
 plane(x,y+.25);r(0,-127*c,128,2*c,'#6b6257');r(0,-136*c,128,1,'#fffdf2')
 g.restore()
 }
 }
 }
 function fittings(){
 for(let x of [-2400,-1536,-768,0,768,1536,2400]){
 if(outside(x,5,116,2))continue
 const edge=Math.abs(x)>2200
 enqueue(x,5,102,5,()=>{
 plane(x,5);g.save();g.scale(1,c)
 for(let k of [-31,31])r(k,-130,1.2,26,'#666359')
 r(-54,-108,108,28,'#27272a');r(-52.5,-106.5,105,24.5,'#dcf1fc')
 const label=(v,u,y,col,font,w)=>{g.fillStyle=col;g.font='bold '+font+'px Arial';g.textAlign='center';g.fillText(v,u,y,w)}
 if(!edge){
 for(let d of [-1,1]){
 r(d*34-9,-104,18,9,'#22272c')
 label(d<0?'1–4':'5–8',d*34,-97,'#fcd773',7,16)
 label(d<0?'←':'→',d*47,-97,'#263442',8,8)
 label(d<0?'ТЦ «Черёмушки»':'ТЦ «Панорама»',d*25,-87,'#24384a',5.5,44)
 }
 label('Профсоюзная ул.',0,-98,'#203445',5,48)
 }else label(x<0?'↑ 1–4   Профсоюзная улица':'Профсоюзная улица   5–8 ↑',0,-92,'#253542',7,98)
 g.restore()})
 }
 for(let x of [-1664,-512,512,1664]){
 if(outside(x,5,48,1))continue
 enqueue(x,5,32,13,()=>{
 box(x,5,0,34,15,4,'#585858')
 box(x,5,4,30,11,66,'#363538')
 plane(x,5.19);g.save();g.scale(1,c)
 if(Math.abs(x)===512){
 r(-14,-68,14,63,'#a71f30');r(0,-68,14,63,'#202748')
 r(-11,-49,9,14,'#e5e2d9');r(3,-49,9,14,'#dcdad5')
 g.font='bold 5px Arial';g.textAlign='center';g.fillStyle='#fff';g.fillText('SOS',-7,-60,12);g.fillText('i',7,-60)
 for(let j of [-17,16])r(j,-80,1.4,80,'#b0afa8')
 }else{
 r(-13,-68,26,60,'#52c8f2');r(-11,-65,22,6,'#edfffe')
 for(let i=0;i<5;i++)r(-10,-51+i*4,18-i*2,1,'#e0fcff')
 r(-11,-23,22,12,'#1487bc')
 }
 g.restore()})
 }
 }
 const layers=[];hallWall();if(wallStudy&&idx===0&&cy===-3&&zoom>=1.65&&!all&&!walking)return;fittings()
 if(cache)g=layerContext(1,el)
 else if(opts.far)train(false)
 deck()
 for(let x=-2304;x<=2304;x+=512){
 if(!on(x,5)||Math.abs(x)<300)continue
 for(let j of [-34,34])box(x+j,4.5,0,3,13,14,'#443932')
 box(x,4.5,14,77,14,3,'#aa6d3f')

 }
 function pillars(y,b,j){
 {
 if(!opts.stone||!on(j,y))return;const id=((2624+j)/128),tex=images['stone'+((id*5+Math.floor(id/4))%6+b)]
 g.save()
 flat(j,y);g.fillStyle='#38271c45';g.beginPath();g.ellipse(0,0,14,2,0,0,Math.PI*2);g.fill()
 plane(j,y+.25)
 g.drawImage(tex,-8,-128*c,16,128*c)
 if(S){let side=S>0?8:-8;tr(2*S,-2*s*C,0,2,2*X(j+side,y+.25),2*Y(j+side,y+.25));g.drawImage(tex,0,-128*c,16,128*c);r(0,-128*c,16,128*c,'#281f1b55')}
 plane(j,y+.251)
 const sheen=g.createLinearGradient(0,-128*c,0,0)
 ;['#41382c59','#fffbe41f','#fff2cf18','#31263132'].forEach((v,i)=>sheen.addColorStop([0,.13,.84,1][i],v))
 r(-8,-128*c,16,128*c,sheen)
 r(S>0?-8:7.3,-126*c,.7,125*c,'#fff9e49a')
 if(zoom>.65){
 for(let l=0;l<4;l++){
 let seed=(id*31+b*17+l*13)%23
 if(seed%3===0)continue
 const base=-32*l-5-seed*.43
 g.beginPath()
 for(let k=0;k<=8;k++){
 let h=base+(k-4)*(seed%2?1.55:-1.6)+Math.sin(k*2.3+seed)*1.4
 g.lineTo(-8+k*2,Math.min(-1,h)*c)
 }
 g.lineWidth=.42;g.strokeStyle=seed%2?'#86554177':'#65574355';g.stroke()
 }
 }
 
 for(let h of [32,64,96])r(-8,-h*c,16,.55,'#6a58545c')
 if(id%5===0){r(-5,-62*c,10,35*c,'#edeade');r(-2,-59*c,.8,28*c,'#cb8144');for(let u=0;u<9;u++)r(0,(-58+u*3)*c,4,.5,'#938e85')}
 box(j,y,0,16,16,1,"#837865");level(j,y-.25,-128*c);r(-8,0,16,16*s,'#d4cabb');r(-7,1*s,14,14*s,'#958d82')
 g.restore()}}
 function bench(){
 level(-128,4.1,-15);r(-44,0,88,13*s,"#d49a5e");r(-44,6*s,88,.55,"#775134");plane(-128,4.5)
 for(let x of [-40,-13,13,39])r(x,-13,3,13,'#2d2927')
 r(-44,-15,88,4,'#563721');r(-44,-15,88,2,'#d89c57')
 }
 function enqueue(x,y,w,d,paint){
 // Overlap is resolved by camera-facing footprint boundaries.
 layers.push({x,y:y*32,w,d,paint,key:x*S+y*32*C})
 }
 function order(a,b){
 if(Math.abs(a.y-b.y)>=(a.d+b.d)/2)return a.y-b.y
 if(Math.abs(a.x-b.x)>=(a.w+b.w)/2)return S*(a.x-b.x)
 return a.key-b.key
 }
 for(let [y,b] of [[2.05,6],[7.95,0]])for(let j=-2496;j<=2496;j+=128)
 if(on(j,y))enqueue(j,y,18,18,()=>{
 const p=residents[selected]
 const fade=crowd&&Math.abs(X(j,y)-X(p[0],p[1]))<20&&Y(j,y)>Y(p[0],p[1])&&Y(j,y)-Y(p[0],p[1])<128*c
 g.save();if(fade)g.globalAlpha=.28;pillars(y,b,j);g.restore()
 })
 enqueue(-128,4.3,88,13,bench)
 function box(x,y,z,w,d,h,col){
  const l=x-w/2,k=y+d/64,t=-c*(z+h)
  plane(l,k);r(0,t,w,h*c,col);r(0,t,w,.7,'#ffefd65e');r(0,t+h*c-.8,w,.8,'#18191d66')
  const u=S>0?l+w:l
  tr(2*S,-2*s*C,0,2,2*X(u,k),2*Y(u,k));r(0,t,d,h*c,mix(col,'#1b1e26',.32))
  level(l,k-d/32,t);r(0,0,w,d*s,mix(col,'#fff1d5',.23))
 }
 function prop(x,y,w,d,h,draw){
  if(!furnished)return
  flat(x,y-d/64);r(-w/2-2,0,w+5,(d+4)*s,'#26190737')
  enqueue(x,y,w,d,()=>{g.save()
  draw((dx,dy,...q)=>box(x+dx,y+dy/32,...q));g.restore()})
 }
 for(let [x,y,col] of [[-141,1.05,'#557777'],[-141,2.46,'#a36145'],[127,1.15,'#56758a'],[128,2.55,'#60775a']]){
 prop(x,y,62,26,20,b=>{
 for(let i of [-28,28])for(let j of [-10,10])b(i,j,0,2,2,13,'#373837')
 b(0,0,10,63,26,3,'#4b443b');b(0,0,13,61,25,5,'#d1c7ac');b(-22*dir,0,18,13,20,3,'#eee3c7')
 b(8*dir,0,14,44,26,6,col);b(-11*dir,0,18,5,26,3,mix(col,'#fbeac9',.35));b(24*dir,0,20,2,26,1,'#d7c99d')
 for(let i of [-12,11])b(-31*dir,i,10,2,2,16,'#4a4541')})}
 for(let [x,y] of [[-88,1.7],[80,1.75],[186,6.4]]){
 prop(x,y,5,53,56,b=>{b(0,0,5,2,51,49,'#648689');for(let j of [-26,0,26])b(0,j,0,2,2,57,'#39494b');b(0,0,54,3,54,2,'#b5b097');b(0,0,38,3,49,2,'#e1cfac')})}
 for(let [x,y] of [[-220,3.55],[211,4.55],[-138,8.7],[134,7.58]]){
 prop(x,y,47,21,37,b=>{for(let i=0;i<3;i++){
 let dx=i===1?12:-12,z=i===2?17:0
 b(dx,0,z,23,20,16,i===2?'#7b694c':'#ad7447')
 for(let k of [-8,8])b(dx+k,0,z,2,21,17,'#604b38')
 b(dx,10,z+7,8,1,5,'#ecd9ab');b(dx,10.6,z+9,5,1,1,'#795436')}
 for(let j of [5,12,19]){b(j,2,16,5,6,9,'#45818c');b(j,2,25,3,4,2,'#c5d9cd')}})}
 for(let [x,y] of [[0,3.7],[105,5.4],[-38,8.65]]){
 prop(x,y,61,25,41,b=>{
 for(let i of [-27,27])for(let j of [-10,10])b(i,j,0,3,3,24,'#4b3c30')
 b(0,0,22,61,25,3,'#a36b40');for(let j of [-6,2,10])b(0,j,25,61,1,.5,'#755038')
 b(-9,2,26,17,12,1,'#efe2bf');b(-10,1,27,11,1,1,'#8b8773')
 b(11,4,26,6,6,6,'#d6cba6');b(22,-4,26,9,8,2,'#42382d');b(22,-4,28,6,6,10,'#ffd27b');b(22,-4,38,9,8,2,'#594632')
 }) }
 hits=[]
 residents.forEach(([x,y,h,f,rest],i)=>{
 if(!crowd||!on(x,y))return
 if(rest){
   hits.push([X(x,y),Y(x,y)-rest.lift*c,h,i,rest.width])
   enqueue(x,y+(rest.pose>=7 && rest.pose<=10 ? .22 : .01),rest.width,12,()=>paintRest({g,tr,X,Y},images.rest,x,y,rest,dir,c))
   return
 }
 hits.push([X(x,y),Y(x,y),h,i])
 enqueue(x,y,14,9,()=>paintPerson({g,tr,X,Y},i===0?images.person:i===1?images.guest:sprites[(i-2)%13],x,y,h,f))})
 layers.sort(order).forEach(l=>l.paint())
 tunnels(10);destinations8()
 if(cache)g=layerContext(2,el)
 else {if(opts.near)train(true);endDetails()}
 function foreground(){
 ribs()
 if(opts.exits&&(idx!==0||walking&&route.y>5))nearEntrances()
 if(idx===2&&opts.exits&&tier===2&&!open8){town(false,true,-16);town(false,true,22)}
 if(!crowd||!on(hx,hy,72))return
 g.setTransform(zoom,0,0,zoom,0,0);const tx=X(hx,hy)*2,ty=(Y(hx,hy)-(residents[selected][4]?.lift||0)*c)*2
 g.beginPath();g.ellipse(tx,ty,24,6+10*s,0,0,7);g.strokeStyle='#172028';g.lineWidth=6;g.stroke();g.lineWidth=3;g.strokeStyle='#ffcf71';g.stroke()
 let v=ty-2*residents[selected][2]-7
 g.beginPath();g.moveTo(tx,v);g.lineTo(tx-10,v-14);g.lineTo(tx+10,v-14);g.closePath();g.strokeStyle='#182331';g.stroke();g.fillStyle='#ffcf71';g.fill()
 }
 foreground()
 if(cache){
   g=target
   repaint=()=>{
     // Fixed layer order preserves occlusion by the island and the portals.
     g.resetTransform()
     g.globalAlpha=1
     if(tier===0)g.clearRect(0,0,el.width,el.height)
     g.drawImage(buffers[0],0,0)
     if(opts.far)train(false)
     g.resetTransform()
     g.drawImage(buffers[1],0,0)
     if(opts.near)train(true)
     g.save();endDetails();g.restore()
     g.resetTransform()
     g.drawImage(buffers[2],0,0)
   }
   repaint()
 }
}
// Invalidate cached scene on any user action or layout change.
let pending=false, motionDirty=false, repaint=null
const buffers=[]
function layerContext(index,source){
 const layer=buffers[index]??=canvas(1,1)
 fitCanvas(layer,source.width,source.height)
 const ctx=layer.getContext('2d')
 if(ctx.reset)ctx.reset();else layer.width=source.width
 ctx.imageSmoothingEnabled=zoom<.95
 return ctx
}
function animateMap(){

 if(tier!==1&&!walking&&!all&&!wallStudy&&!window.panorama){
   motionDirty=true
 }else{ frame=null;update() }
}
function update(){
 if(!window.ready)return
 repaint=null;pending=true
}
const mk=(section,n,fn)=>{let b=document.createElement('button');b.textContent=n;b.onclick=fn;$(section).append(b);return b}
const levels=['Вместе','Наземный','Подземный'].map((n,i)=>mk('levels',n,()=>{
 if(tier===i)return
 focusSide=0;lastGesture=0;tier=i;opts.street=i!==2
 if(all){update();return}
 if(i!==2&&Math.abs(cx)>136)cx=0
 if(i===0){go(cx,5,180,[.72,.44,.26][idx]);return}
 const outer=Math.abs(cx)>82,portal=outer&&(cy<-11||cy>21),py=cy>21?24:-14
 go(cx,i===1?(outer?py:opts.road?5:-8):outer?(portal?py:3):i===2?5:0,i===1?opts.road?220:253:outer?(portal?209:132):i===2?40:opts.road?104:155,i===0&&opts.road&&!outer?.64:clamp(zoom,.53,1.55))
}))
const cams=['1 · Наблюдение','2 · Повседневный','3 · Управление'].map((n,i)=>mk('cam',n,()=>{idx=i;strictSide=false;modes[0][0]=6;update()}))
for(const [name,x] of [['Левый торец',-82],['Правый торец',82],['← Тоннель',-121],['Тоннель →',121]])mk('cam',name,()=>{tier=2;idx=2;strictSide=false;dir=x<0?-1:1;Math.abs(x)===82?go(x,5,58,1.22):go(x,11.5,34,1.46)})
for(const [name,x,y,z,k] of [['Вход 8',101,15,158,.59],['Лестница № 8',106,24,198,1.34],['Переход № 8',100.18,16,161,1.34],['Турникеты',96.5,5,150,1.55],['Спуск на платформу',92,5,110,1.14]])mk('eight',name,()=>{open8=x===100.18||x===106;tier=2;idx=2;dir=x===100.18||x===92||x===96.5?-1:1;strictSide=false;opts.exits=true;go(x,y,z,k)})
const glass8=mk('eight','Павильоны',()=>{open8=!open8;frame=null;update()})
for(let [n,x,k] of [['Зал',0,.92],['Стена',0,2.05],['Схема линии',8,2],['SOS',16,1.55],['К лестнице',-75,1]])mk('hall4',n,()=>{tier=2;idx=k>=2?0:2;strictSide=false;modes[0][0]=6;dir=-1;ceiling=k>=2?0:1;frame=null;go(x,k>=2?-3:5,k>=2?73:62,k);wallStudy=k>=2;if(wallStudy)walking=false})
mk('hall4','Колонны',()=>{tier=2;idx=2;dir=-1;opts.stone=true;ceiling=1;frame=null;go(10,3,63,1.8)})
const roofButton=mk('hall4','Потолок',()=>{ceiling=(ceiling+1)%3;frame=null;update()})
const wallButtons=['До 2024 года','После 2024 года'].map((label,i)=>mk('finish',label,()=>{modern=!!i;frame=null;update()}))
const sideButton=mk('cam','0°',()=>{strictSide=idx!==0||!strictSide;idx=0;modes[0][0]=strictSide?0:6;update()})
let strictSide=false
const dirs=[-1,1].map(d=>mk('cam',d<0?'↗':'↘',()=>{dir=d;update()}))
const buttons=Object.keys(opts).map((k,i)=>[k,mk('layers',['Жители','Обстановка','Колонны','Белый поезд','Синий поезд','Грунт','Улица','Входы','Застройка','Дорога','Транспорт'][i],()=>{opts[k]=!opts[k];if(k==='cars'&&opts.cars)opts.road=true;if(k==='city'&&opts.city)opts.street=true;update()})])
const roads=[['Профсоюзная',0,.81],['Перекрёсток',45,.65],['Разделитель',0,1.17],['Над платформой',0,.56]].map(([n,x,k],i)=>mk('roadnav',n,()=>{
 tier=i===3?0:1;opts.street=opts.road=true
 go(x,5,i===3?180:220,i===3?[.72,.44,.26][idx]:k)
}))
function go(x,y,z,k){clearTimeout(navTimer);navigating=false;wallStudy=false;focusSide=z>=200?1:z<=120?2:0;lastGesture=0;anchorX=anchorY=.5;all=false;cx=x;cy=y;cz=z;zoom=k;update()}
for(let [n,x,z,k] of [['Район',-12,620,.096],['Черёмушки',-96.5,430,.43],['Парковка',0,238,.54],['Панорама',84.5,357,.43]])mk('jump',n,()=>{opts.city=opts.street=true;go(x,-15,z,k)})
for(let [n,x,y,z,k] of [['Сквер',0,-8,252,1.25],['Остановка',22.75,-8,252,1.45],...ends.flatMap(([s,v,k],i)=>[-1,1].map((q,j)=>['Вход '+(1+2*i+j),k+q*9.35,-14,235,1.1])),['Разрез',0,5,180,[.72,.44,.26][idx]]])mk('jump',n,()=>{opts.street=true;if(n.startsWith('Вход')){opts.exits=true;dir=n.endsWith('1')||n.endsWith('3')?-1:1}if(n==='Разрез'){tier=0;k=[.72,.44,.26][idx]}go(x,y,z,k)})
stops.forEach(([x,y,z],i)=>mk('jump',['П1 · П2','Вестибюль 1','Л3','Центр','Л4','Вестибюль 2','П3 · П4'][i],()=>{if(i!==3)opts.exits=true;go(x,y,tier===0&&z===145?125:z,i===3?1:i===0||i===6?.55:.66)}))
for(let [s,v,k] of ends){
 for(let q of [-1,1])mk('jump','Вход '+((s<0?5:7)+(q>0?1:0)),()=>{opts.exits=true;dir=q;go(k+q*9.35,24,235,1.1)})
 mk('jump',s<0?'К1 · насквозь':'К2 · насквозь',()=>{opts.exits=true;tier=2;idx=2;dir=s;go(k,5,140,.43)})
}
function pick(i){const residents=cast();if(tier===1)return;selected=(i+residents.length)%residents.length;let [x,y]=residents[selected];opts.people=true;go(x/32,y,29,2)}
$('person').onclick=()=>pick(selected);$('prev').onclick=()=>pick(selected-1);$('next').onclick=()=>pick(selected+1)
$('full').onclick=()=>{all=true;opts.exits=true;update()}
$('pos').oninput=()=>go(+$('pos').value,tier===1&& !opts.road?-11:5,tier===1?253:Math.abs(+$('pos').value)>90?125:40,Math.max(.36,zoom))
const autoBtn=mk('levels','Автофокус',()=>{automatic=!automatic;update()})
$('bends9').setAttribute('d',Array.from({length:542},(_,i)=>(i?'L':'M')+i*4+' '+(44-2.5*alignment9(i*4-1082)[0])).join(' '))
$('curve9').setAttribute('d',Array.from({length:542},(_,i)=>(i?'L':'M')+i*4+' '+(92-5*alignment9(i*4-1082)[1])).join(' '))
$('west8').onclick=()=>travel8(-limit8)
$('east8').onclick=()=>travel8(limit8)
$('home8').onclick=()=>travel8(0)
$('range8').oninput=()=>travel8(+$('range8').value)
$('back8').onclick=()=>travel8((all?0:cx)-100)
$('next8').onclick=()=>travel8((all?0:cx)+100)
function refresh(){
 const at=all?0:Math.round(cx), dist=Math.abs(at)-82
 $('range8').value=at
 $('marker9').setAttribute('transform','translate('+(1082+at)+' 0)')
 $('read8').textContent=dist<=0?'Новые Черёмушки · по 1 км от торцов':station8(at)+' · '+dist+' м от торца · ещё '+(1000-dist)+' м · '+(-alignment9(at)[1]<.05?'уровень платформы':(-alignment9(at)[1]).toFixed(1).replace('.',',')+' м ниже платформы')
 $('back8').disabled=at<=-limit8;$('next8').disabled=at>=limit8

 $('route').setAttribute('aria-pressed',walking)
 $('route').textContent=walking?'Скрыть путь':'Путь жителя'
 if(!walking)$('place').textContent='П'+route.id
 trafficFrame()
 autoBtn.hidden=tier!==0;autoBtn.setAttribute('aria-pressed',automatic);autoBtn.textContent=tier===0&&metroAmount===0?'Обзор · улица':!automatic?'Оба всегда':visibility>.99?'Автофокус':focusSide===1?'Фокус · улица':'Фокус · метро'

 $('roadnav').style.display=tier===2?'none':'flex'

 levels.forEach((b,i)=>b.setAttribute('aria-pressed',tier===i))
 for(let id of ['person','prev','next'])$(id).hidden=tier===1
 for(let b of $('jump').children){
 let j=[...$('jump').children].indexOf(b)
 b.hidden=tier===1?j>=10&&!b.textContent.startsWith('Вход'):tier===2?j<11&&!b.textContent.startsWith('Вход'):false
 }
 for(let [k,b] of buttons)b.hidden=k==='street'||(tier===1&&!['people','city','exits','road','cars'].includes(k))||(tier===2&&['city','road','cars'].includes(k))
 $('full').textContent=['Станция и город','Вся улица','Вся станция'][tier]

 let active=(b,state)=>b.setAttribute('aria-pressed',state)
 roofButton.textContent=['Потолок · скрыт','Потолок · разрез','Потолок · балки'][ceiling];glass8.setAttribute('aria-pressed',!open8);wallButtons.forEach((b,i)=>active(b,modern===!!i));active(sideButton,idx===0&&strictSide);cams.forEach((b,i)=>active(b,i===idx&&(!strictSide||idx!==0)));dirs.forEach((b,i)=>active(b,i===(dir+1)/2));buttons.forEach(([k,b])=>active(b,opts[k]));active($('full'),all)
 $('zo').textContent=(zoom*100).toFixed(zoom<.1?1:0)+'%'
 $('person').textContent='Житель '+(selected+1)
 $('stat').textContent=(all?(tier===2?'Вся станция':'Весь район'):'X '+at+' м')+'　·　'+[strictSide?'0°':'6°','18°','35,26°'][idx]
 $('pos').style.display=Math.abs(at)>120?'none':''; $('pos').value=all?-1.67:cx
 mg.clearRect(0,0,2000,132)
 const u=x=>36+(x+120.17)*1928/237,v=y=>9+(y+16)*2.65
 function m(x,y,w,d,t){mg.fillStyle=t;mg.fillRect(u(x),v(y),w*1928/237,d*2.65)}
 if(tier===1||tier===0&&metroAmount===0){
 m(-120,-12,237,17,'#606f72');if(opts.road){m(-120,-5,237,20,'#646e7d');for(let [x,w] of [[-120,64],[-34,68],[56,61]])m(x,4, w,2.8,'#9ec376')}if(opts.city){m(-120,-16,63.5,5,'#d8b9a2');m(56.5,-16,56,5,'#e29954')}
 for(let [sign,w,x] of ends)for(let q of [-1,1])for(let y of [-16,22])m(x+q*9.35-7.3,y,14.6,4,'#fff1bb')
 }else{
 m(-82,-3,164,16,'#47616f');m(-82,0,164,10,'#9ea7a0')
 if(opts.far)m(-77.54,-2.7,155.08,2.45,'#67b7de')
 if(opts.near)m(-77.54,10.2,155.08,2.45,'#e5eaea')
 for(let [sign,w,x] of ends){
 for(let y of [-16,22])m(x-16.65,y,33.3,4,'#deac78');m(x-2.35,-16,4.7,42,'#83acbc');m(sign<0?-94.48-w:94.48,-3,w,16,'#c4b998');m(sign<0?-94.48:82,2.5,12.48,5,'#deb27f')}
 if(opts.city&&opts.street){m(-120,-16,63.5,2,'#e5c0b6');m(56.5,-16,56,2,'#f7ac62')}
 mg.fillStyle='#163235';mg.font='bold 25px Arial';mg.textAlign='center';mg.fillText('164 м',u(0),v(7))}
 if(tier===0&&opts.road){m(-120,axis-.3,237,.6,'#ffd17b')}
 let d=all?237:W/(32*zoom*current[0]),l=all?-120.17:cx-d/2
 mg.strokeStyle='#ffb45f';mg.lineWidth=4;mg.strokeRect(u(l),4,u(l+d)-u(l),124)
 mg.fillStyle='#ffb15a';mg.fillRect(u(cx)-3,3,6,126)
}
function loc(e,canvas=display){let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
function jumpMap(e){let [a,b]=loc(e,map),x=clamp((a*2000-36)*237/1928-120.17,-120.17,116.83),y=clamp((b*132-9)/2.65-16,-16,26);go(x,tier===1?(opts.road?5:-12):Math.abs(x)<82?5:y,tier===1?253:Math.abs(x)<82?40:y<-11?186:118,Math.max(.65,zoom))}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);jumpMap(e)};map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))jumpMap(e)}
$('minus').onclick=()=>factor(.77);$('plus').onclick=()=>factor(1.3)
display.onwheel=e=>{e.preventDefault();factor(Math.exp(clamp(-e.deltaY*.0018,-.24,.24)),...loc(e))}
let pts=new Map(),moved=false,travel=0
const gap=()=>{let [a,b]=pts.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
display.onpointerdown=e=>{display.setPointerCapture(e.pointerId);pts.set(e.pointerId,loc(e));moved=pts.size>1;travel=0;if(pts.size===2&&tier===0){let [a,b]=pts.values();anchorX=(a[0]+b[0])/2;anchorY=(a[1]+b[1])/2;focusSide=atPoint(anchorX,anchorY)||focusSide}}
display.onpointermove=e=>{
 if(!pts.has(e.pointerId))return;if(pts.size===1&&moved&&travel===0)return
 let old=pts.get(e.pointerId),pt=loc(e),d=pts.size===2?gap():0;pts.set(e.pointerId,pt)
 if(d){let [a,b]=pts.values();moved=true;const dx=(pt[0]-old[0])/2,dy=(pt[1]-old[1])/2;factor(gap()/d,(a[0]+b[0])/2-dx,(a[1]+b[1])/2-dy,true);moveView(dx*W,dy*H);return}
 let dx=(pt[0]-old[0])*W,dy=(pt[1]-old[1])*H;travel+=Math.abs(dx)+Math.abs(dy);if(travel<4||all)return
 moved=true
 moveView(dx,dy);lastGesture=0;focusSide=0;anchorX=anchorY=.5;update()
}
display.onpointercancel=e=>pts.delete(e.pointerId)
display.onpointerup=e=>{
 pts.delete(e.pointerId);if(moved)return
 let [u,v]=loc(e),x=u*W,y=v*H
 if(tier===0&&all){factor(3,u,v);return}
 if(all){let [C,B,S,D,c]=current;let xx=clamp((x-project(0,5))/(zoom*C*32),-120.17,116.83);go(xx,tier===1?(opts.road?5:-12):5,tier===1?253:Math.abs(xx)>90?120:40,.72);return}
 let min=Infinity,id=-1
 for(let [a,b,h,i,w=28] of hits){let dist=Math.hypot((a*scale-x)/Math.max(10,w*.5*zoom),((b-h/2)*scale-y)/Math.max(11,h*zoom*.55));if(dist<1.3&&dist<min){min=dist;id=i}}
 if(id>=0&&(tier!==0||atPoint(u,v)===2))pick(id)
}
window.onkeydown=e=>{if(e.target?.type==="range"||e.ctrlKey||e.metaKey||e.altKey)return
 if(['1','2','3'].includes(e.key))cams[+e.key-1].click()
 if(['4','5','6'].includes(e.key))levels[+e.key-4].click();if(e.key==='0')$('full').click()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(clamp(cx+(e.key==='ArrowLeft'?-1:1)*5/zoom,tier===2?-limit8:-120.17,tier===2?limit8:116.83),cy,cz,zoom)}
 if(e.key==='+'||e.key==='=')factor(1.3);if(e.key==='-')factor(.77)}
window.onresize=update
export async function load(){
 const jobs=[]
 for(const [k,url] of Object.entries(data)){
   if(k==='birch'||k==='street'){
     Object.defineProperty(images,k,{configurable:true,get(){
       const image=new Image()
       Object.defineProperty(images,k,{value:image})
       image.src=url
       image.decode().then(()=>{frame=null;update()}).catch(()=>{$('stat').textContent='Ошибка текстуры '+k})
       return image
     }})
   }else{
     const im=new Image();im.src=url;images[k]=im;jobs.push(im.decode())
   }
 }
 await Promise.all(jobs)
 window.ready=true
 pending=true
 return el
}
let performanceTick=0
export function advance(time){
 performanceTick=time
 tick(time)
 if(pending){
   pending=false
   if(!navigating)motionDirty=false
   render();refresh()
   motionDirty=false
   return true
 }
 if(motionDirty){
   if(navigating){render();motionDirty=false;return true}
   if(tier===0){
     if(repaint&&frame)repaint()
     else frame=null
     render()
   }else if(repaint)repaint()
   else render()
   motionDirty=false
   return true
 }
 return false
}
