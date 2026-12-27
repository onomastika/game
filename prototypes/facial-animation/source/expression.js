const names=['Нейтрально','Лёгкая улыбка','Недовольство','Тревога','Усталость','Взгляд вправо']
function expression(ctx,F,i,mode,b,m,eyes){
 if(!mode||!F||F[2]!==0)return
 const [x,y,,s]=F,[u,v]=lips[i][0]
 const dot=(a,h,c)=>{ctx.fillStyle='#'+c;ctx.fillRect(x+a*s,y+h,1,1)}
 const [l,r,h]=[[4,9,10],[5,10,9],[5,10,8]][i]
 if(mode<=3&&!m){
  const off=mode===1?-1:1
  dot(u-1,v+off,'bf7651');dot(u+2,v+off,'bf7651')
  dot(u,v,'9d5039');dot(u+1,v,'a4553a')
 }
 if(mode===2||mode===3){
  const t=mode===2?1:-1
  for(let [a,d] of [[l,1],[r+1,-1]]){
   dot(a,h-2,'8b5136');dot(a+d,h-2,'633220')
   dot(a+2*d,h-2+t,'713921')
  }
 }
 if(b)return
 if(mode===4)applyEyes(ctx,F,eyes,1)
 if(mode===5)for(let a of [l,r]){
  dot(a,h,i?'dca77d':'bca28b');dot(a+1,h,'2d1914')
 }
}
