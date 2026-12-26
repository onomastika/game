import {alignment9} from './world'
import type {View} from './view'
interface TrainView extends View {
 S:number; C:number; s:number; c:number
 on:(x:number,y:number,pad:number)=>boolean
 plane:(x:number,y:number)=>void
 level:(x:number,y:number,z:number)=>void
 r:(x:number,y:number,w:number,h:number,color:string)=>void
 images:Record<string,CanvasImageSource>
}
// Body coordinates in world pixels. All eight carriages depend on one centre in metres.
export function carriage(i:number,centre=0){
 if(!Number.isInteger(i)||i<0||i>=8)throw RangeError('carriage')
 const x=centre*32-2481.28+(i?643.84+(i-1)*612.48:0)
 return {x,w:(i===0||i===7?20.12:19.14)*32}
}
export function paintTrain({g,tr,X,Y,S,C,s,c,on,plane,level,r,images}:TrainView,near:boolean,centre=0){
 const y=near?12.88:-.12
 for(let n=0;n<8;n++){
 const i=S>0?n:7-n
 const {x,w}=carriage(i,centre)
 const [b,h]=alignment9(x/32),[b1,h1]=alignment9((x+w)/32)
 const ax=C-S*(b1-b)*32/w, ay=s*((C===1?0:S)+(b1-b)*C*32/w)-c*(h1-h)*32/w
 const px=X(x,y+b),py=Y(x,y+b)-32*c*h
 if(on(x+w/2,y+b,900)&&Math.abs(x+w/2)<1120*32){
 const plane=(_:number,v:number)=>tr(2*ax,2*ay,0,2,2*(px-S*(v-y)*32),2*(py+s*C*(v-y)*32))
 const level=(_:number,v:number,z:number)=>tr(2*ax,2*ay,-2*S/(s||1),2*C,2*(px-S*(v-y)*32),2*(py+s*C*(v-y)*32+z))
 g.save()
 const edgeDistance=1106-Math.abs(x+w/2)/32
 g.globalAlpha*=Math.min(1,Math.max(0,edgeDistance/22))

 plane(x,y);r(0,-100*c,w,117*c,'#24272b')
 for(let b of [90,w-90]){r(b-42,13*c,84,15*c,'#151a1e');for(let l of [b-28,b+28]){r(l-9,20*c,18,14*c,'#3b3b3d')}}
 g.drawImage(images[near?'room5':'room4'],0,42,512,102,2,-103*c,w-4,104*c)
 level(x,y-2.75,-103*c);r(0,0,w-2,88*s,near?'#b0bec6':'#446575')
 for(let j=38;j<w-52;j+=106){r(j,12*s,58,61*s,'#26384658');r(j,13*s,56,2*s,'#ffffff75')}
 if((S>0&&i===7)||(S<0&&i===0)){let u=x+(S>0?w:0)
 tr(2*S,-2*s*C,0,2,2*(px+ax*(u-x)),2*(py+ay*(u-x)));r(0,-103*c,88,104*c,near?'#b4b6b8':'#304956');r(6,-89*c,76,46*c,'#192932')
 for(let k of [11,69])r(k,-25*c,8,6,(S>0)===near?'#fff5ac':'#ff3342')}
 // Shade the body and roof continuously across each portal.
 for(const roof of [false,true]){
 if(roof)level(x,y-2.75,-103*c);else plane(x,y)
 const shade=g.createLinearGradient(0,0,w,0)
 for(let j=0;j<=8;j++){
 const d=Math.abs(x+w*j/8)/32
 const alpha=Math.min(.77,Math.max(0,(d-82)/18),Math.max(0,(1082-d)/16))
 shade.addColorStop(j/8,'rgba(7,11,20,'+alpha+')')
 }
 g.fillStyle=shade;g.fillRect(0,roof?0:-103*c,w,roof?88*s:120*c)
 }
 g.restore()
 }
 }
}
