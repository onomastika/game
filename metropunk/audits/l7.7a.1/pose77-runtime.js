// L7.7a.1: metadata generated once from the approved, unmodified atlas.
const restGeometry=REST_META.map(q=>({b:q.b,a:q.a,mask:Uint8Array.from(atob(q.m),ch=>ch.charCodeAt(0))}))
function viewRest(slot){return Rt===2?activeRest(slot):-1}
function restRenderX(x,k){return k>=5&&k<=8?x-24:x}
function restVisual(k,x,y,sign){
 const {b:[l,t,r,b],a:[ax,ay]}=restGeometry[k],flat=k>=5&&k<=8;
 const X=Math.round(x*2)/2,Y=Math.round(y*2)/2
 const left=X+Math.min(sign*(l-ax),sign*(r-ax))/2,right=X+Math.max(sign*(l-ax),sign*(r-ax))/2;
 const top=Y+(t-ay)/2,bottom=Y+(b-ay)/2
 // Supine/sidelying cells share the pelvis/root from the source rasterizer (64,76).
 const sx=flat?(l+r)/2-ax:0,sy=flat?sx*.38+3:k===2?6:0,rx=flat?(r-l)/2+3:Math.max(14,(r-l)/2),ry=flat?10:5,angle=flat ? .36 : 0
 return {k,flat,sign,X,Y,ax,ay,left,right,top,bottom,cx:(left+right)/2,cy:(top+bottom)/2,sx,sy,rx,ry,angle}
}
function restOpaque(p,x,y){
 const {b:[l,t,r,b],mask}=restGeometry[p.k]
 const u=Math.floor(p.ax+(x-p.X)*2*p.sign),v=Math.floor(p.ay+(y-p.Y)*2)
 if(u<l||u>=r||v<t||v>=b)return false
 const n=(v-t)*(r-l)+u-l
 return !!(mask[n>>3]&(1<<(n&7)))
}
// All pointer coordinates use the same logical dimensions as drawing.
function pickResident(hits,x,y,scale){
 let best=-1,score=Infinity,priority=-1
 for(const [u,c,h,slot,rr=14,p] of hits){
  let rank=0,d
  if(p){
   const xx=x/scale,yy=y/scale,exact=restOpaque(p,xx,yy)
   const minX=Math.max((p.right-p.left)*scale/2,10),minY=Math.max((p.bottom-p.top)*scale/2,11)
   const dx=Math.max(0,Math.abs(x-p.cx*scale)-(p.right-p.left)*scale/2),dy=Math.max(0,Math.abs(y-p.cy*scale)-(p.bottom-p.top)*scale/2)
   if(!exact&&Math.hypot(dx,dy)>Math.max(3,10-Math.min(minX,minY)))continue
   rank=exact?2:0;d=Math.hypot((x-p.cx*scale)/minX,(y-p.cy*scale)/minY)
  }else{
   d=Math.hypot((u*scale-x)/Math.max(10,rr*scale),((c-h/2)*scale-y)/Math.max(11,h*scale*.55))
   if(d>=1.3)continue
   rank=d<.9?1:0
  }
  if(rank>priority||rank===priority&&d<score){best=slot;priority=rank;score=d}
 }
 return best
}
function paintPose(ctx,transform,p){
 const {k,flat,sign,X,Y,ax,ay,sx,sy,rx,ry,angle}=p
 ctx.save();transform(sign,0,0,1,2*X,2*Y)
 ctx.fillStyle="#1e16144d";ctx.beginPath();ctx.ellipse(sx,sy,rx,ry,angle,0,Math.PI*2);ctx.fill()
 ctx.imageSmoothingEnabled=false;ctx.drawImage(Re.rest76,k%4*128,(k>>2)*128,flat?128:80,128,-ax,-ay,flat?128:80,128);ctx.restore()
}
// The occluder is faded only when it is in front of a visible rest sprite.
// Compare projected obstacle bounds to a cached sprite rectangle, no pixel reads.
function restOccluded(poses,x,y,width,height,depth,sort){
 return poses.some(p=>sort(p)&&p.right>x-width/2&&p.left<x+width/2&&p.bottom>y-height&&p.top<y+depth)
}
