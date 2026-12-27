// External elapsed time in ms, negative when silent. No internal clock.
const lips=[[[7,13],[12,12],[14,13]],[[8,13],[16,11],[18,11]],[[7,12],[12,11],[14,12]]]
const beats=[[0,120,1],[200,160,2],[460,100,1],[720,120,1],[960,140,2],[1180,100,1],[1620,140,2],[1840,100,1],[2100,120,1],[2300,160,2]]
function mouth(elapsed,variant,rate=1){
 if(elapsed<0||!variant)return 0
 const t=elapsed*rate%2840
 for(let i=0;i<beats.length;i++){
  let [start,len,shape]=beats[i]
  if(t<start)return 0
  if(t<start+len)return variant===3&&(i===2||i===5||i===8)?0:variant===2?shape:1
 }
 return 0
}
function drawMouth(ctx,F,face,state){
 if(!state||!F||F[2]>2)return
 const [x,y,j,s]=F,[u,v]=lips[face][j]
 function dot(dx,dy,color){
  ctx.fillStyle=color;ctx.fillRect(x+(u+dx)*s,y+v+dy,1,1)
 }
 dot(0,0,'#542521');dot(1,0,'#6c3025')
 if(state===2){dot(0,1,'#843d32');dot(1,1,'#a75340')}
}
