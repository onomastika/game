const [anchors,profiles,originalEyes]=DATA
const activeFaces=[3,5,8]
function face(ctx,i,n,X,Y,time,elapsed,level,emotion=0,boost=true){
 const F=anchors[n]
 if(!level||!F)return
 const [x,y,j,s]=F,[eye,[u,v]]=profiles[i+'_'+j],idx=activeFaces.indexOf(i)
 const span=4200+i*167,phase=(time+6200-((i*1733+760)%5900))%(span*2)
 const t=phase>=span+360?phase-span-360:phase
 const strong=level===1,accent=strong&&boost
 const b=eye.length?(accent&&t>=15&&t<185?2:strong&&t>=25&&t<175?2:blink(t,level)):0,rate=[1,.91,1.12,1,.93,.91,.9,1.03,1.12,.97][i],m=mouth(elapsed,3,rate)
 if(!b&&!m&&!(emotion&&level===2&&j===0))return
 const dot=(a,h,col)=>{ctx.fillStyle='#'+col;ctx.fillRect(X+x+a*s,Y+y+h,1,1)}
 if(level===2&&emotion&&j===0){
  if(idx>=0)expression(ctx,[X+x,Y+y,j,s],idx,emotion,b,m,originalEyes[idx])
  else{
   if(emotion<=3&&!m){
    for(let a of [u-1,u+2])dot(a,v+(emotion===1?-1:1),'b46c50')
    dot(u,v,'92503b');dot(u+1,v,'95513c')
   }
   if(eye.length&&(emotion===2||emotion===3)){
    for(const [a,h] of [eye[0],eye.at(-1)]){
     const dir=a<u?1:-1
     dot(a,h-2,'834a31');dot(a+dir,h-2,'703d2a');dot(a+2*dir,h-(emotion===2?1:3),'8c4b32')
    }
   }
  }
 }
 let lid=b||((level===2&&emotion===4&&j===0)?1:0)
 if(lid)for(const p of eye)dot(p[0],p[1],accent&&['ad6b4f','945435'].includes(p[2])?'522d23':strong&&p[2]==='ad6b4f'?'6d3929':p[lid+1])
 if(m){
  dot(u,v,strong?(i===9?'603324':'441f1b'):idx>=0?'542521':i===9?'764234':'623023')
  if(strong&&mouth(elapsed,2,rate)===2){
   dot(u,v+1,accent?(i===9?'80412f':'78392e'):i===9?'995b47':'a55540')
   if(accent&&j===0)dot(u+1,v+1,i===9?'ad6952':'aa604a')
  }
  dot(u+1,v,strong?(i===9?'754333':'58261e'):idx>=0?'6c3025':i===9?'874e3a':'783c2a')
 }
}
