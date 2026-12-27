// Times are supplied by the host. One shared clock, no timers per actor.
function blink(ms,variant){
 if(!variant||ms<0||ms>=200)return 0
 if(variant===1)return ms>=40&&ms<160?2:0
 return ms<60||ms>=140?1:2
}
function applyEyes(ctx,frame,views,state){
 if(!frame)return
 const [x,y,j,s]=frame
 if(!state||j>=3)return
 for(const p of views[j]){
  ctx.fillStyle='#'+p[state+1]
  ctx.fillRect(x+s*p[0],y+p[1],1,1)
 }
}
