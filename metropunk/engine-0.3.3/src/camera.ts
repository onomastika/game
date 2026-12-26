const rad=Math.PI/180
const modes=[[6,0],[18,20],[35.26438968,45]]

export function basis(idx:number,dir:number,strictSide:boolean){
 const [p,a]=modes[idx],s=Math.sin(p*rad),c=Math.cos(p*rad),C=Math.cos(a*rad)
 const S=dir*(idx?Math.sin(a*rad):strictSide?0:18/188.8)
 return {p,a,s,c,C,S,T:idx?S:0}
}
export function projection(idx:number,dir:number){
 const {C,s,c,T}=basis(idx,dir,false)
 return [C,s*T,c,0]
}
export function fromShift(d:number,c:number){return d/c}
type Pan={idx:number,dir:number,cx:number,cz:number,tier:number,zoom:number}
export function pan({idx,dir,cx,cz,tier,zoom}:Pan,dx:number,dy:number,limit:number){
 const [C,B,c]=projection(idx,dir)
 const x=Math.max(tier===2?-limit:-140,Math.min(tier===2?limit:136,cx-dx/(32*zoom*C)))
 const z=(cz*c+dy/zoom+(x-cx)*32*B)/c
 return {cx:x,cz:Math.max(-500,Math.min(2500,z))}
}
export {rad,modes}
