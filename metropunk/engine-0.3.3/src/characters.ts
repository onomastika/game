import type {View} from './view'
const people=[[-235,5.8,56,0],[-209,2.9,52,0],[-159,4.7,56,2],[-98,4.7,54,2],[-44,1.2,55,0],[-25,7,58,1],[32,3.2,51,0],[81,6.9,58,1],[108,5.2,56,0],[149,1,57,0],[169,8.8,52,1],[219,3.2,54,0],[237,8.4,58,1]]
const residents=[[0,5.6,56,0],[-128,4.7,56,0],...people, ...[[-184,6.7],[-74,6.4],[-21,2.45],[20,1.15],[61,4.9],[187,2],[213,7.7],[-221,8.8],[-90,8.1],[38,8.86],[137,4.3],[-191,1.05],[-32,5.14],[16,7.55],[195,9.2]].map(([x,y],i)=>[x,y,51+i%7,i%2])]

export {residents,people}
export function advanceWalker(position:number,heading:number,length:number,ms:number){
 const next=position+heading*Math.min(ms,70)*.00132
 return {travelled:Math.max(0,Math.min(length,next)),heading:next>length||next<0?-heading:heading}
}
 export function paintPerson({g,tr,X,Y}:View,tex:CanvasImageSource,x:number,y:number,height=56,frame=0){
 g.save()
 
 tr(2,0,0,2,Math.round(2*X(x,y)),Math.round(2*Y(x,y)))
 g.fillStyle='#1e16144d';g.beginPath();g.ellipse(0,0,11,2,0,0,Math.PI*2);g.fill()
 g.drawImage(tex,frame*64,0,64,56,-Math.round(height*4/7),-height,Math.round(height*8/7),height);g.restore()
 }
 
