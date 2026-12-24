const clamp=(v,a=0,b=255)=>Math.min(b,Math.max(a,v)),round=Math.round;
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(g,x,y,u,v,c){
 x=round(x);y=round(y);u=round(u);v=round(v);
 let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);g.fillStyle=c;
 for(let i=0;i<=n;i++)g.fillRect(round(x+(u-x)*i/n),round(y+(v-y)*i/n),1,1)
}
function oval(g,x,y,rx,ry,c){for(let t=-ry;t<=ry;t++){let h=round(rx*Math.sqrt(1-t*t/(ry+.2)**2));rect(g,x-h,y+t,2*h+1,1,c)}}
function polygon(g,c,...pts){
 const ys=pts.filter((_,i)=>i%2);
 for(let y=Math.min(...ys);y<Math.max(...ys);y++){
  let xs=[];
  for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
   let a=pts[i+1],b=pts[j+1];
   if((a<=y&&b>y)||(b<=y&&a>y))xs.push(pts[i]+(y+.5-a)*(pts[j]-pts[i])/(b-a))
  }
  xs.sort((a,b)=>a-b);
  for(let t=0;t<xs.length;t+=2){let a=round(xs[t]),b=round(xs[t+1]);if(b>a)rect(g,a,y,b-a,1,c)}
 }
}
function rgb(hex){let n=parseInt(hex.slice(1),16);return [n>>16,(n>>8)&255,n&255]}
function color(a){return '#'+a.map(x=>clamp(round(x)).toString(16).padStart(2,'0')).join('')}
function mix(c,d,p){let b=rgb(d);return color(rgb(c).map((v,i)=>v*(1-p)+p*b[i]))}
const inks=['#c96834','#5d8992','#838758','#566886','#a4555c','#c0a480','#55575d'];
const state = {person:0,pack:true,coat:0,flip:false};
const heads={
7:[' abbb ','abccc ','abass ','abakf ',' asssf','  sds ','  ds  '],
8:['  abb  ',' abccb ','abbbba ','abadsf ','aasakf ',' aasssf','  dsds ','   ds  '],
9:['  abbb  ',' abcccb ','abbbbba ','abbbdsf ','aabasss ','absaeks ',' aassssf','  addss ','   ads  '],
10:['  abbbb  ',' abccccb ','abbbbbba ','abbbbdss ','ababasfs ','abdasaks ',' aassesff','  adssds ','   dddsf ','    add  '],
11:['   abbb   ',' abcccccb ','abbbbbbbb ','abbabbbba ','abbbaasfs ','abadaasss ','abdsaskfs ',' aadasessf','  addssds ','   dddssf ','    addd  ']};
function tint(r,g,b,grade,night){
 let y=.30*r+.57*g+.13*b,sat=[.56,1,1.24][grade];
 r=y+(r-y)*sat;g=y+(g-y)*sat;b=y+(b-y)*sat;
 if(grade===0){r=r*.95+3;g=g*.98+5;b=b*.98+9}
 if(grade===2){r=r*1.09-7;g=g*1.08-7;b=b*1.08-6}
 if(night)return [r*.77+y*.14+7,g*.39+y*.06+1,b*.40+9];
 return [r,g,b]
}
function passenger(st,who={},night=0){
 let {head:H,build,edge,detail:d,grade}=st;
 const fem=who.fem??state.person===1, bag=who.bag??state.pack, jacket=inks[who.coat??state.coat];
 const skin=['#edaf7c','#c78358','#a86043','#ffcc99'][who.skin||0],hair=['#392b29','#655040','#87817b','#262330','#996445'][who.hair??(fem?4:0)];
 const out=canvas(32,56),g=out.getContext('2d'),body=canvas(32,56),b=body.getContext('2d');
 const ink='#171b27',shadow='#202234',jeans=who.pants|| (fem?'#3e4148':'#475e74');
 const ramp=c=>[mix(c,ink,.78),mix(c,shadow,.53),mix(c,shadow,.27),c,mix(c,'#ffe2ae',.30),mix(c,'#fff5d3',.59)];
 const A=ramp(jacket),J=ramp(jeans),D=ramp(fem?'#865137':'#515b51'),L=ramp(skin),T=ramp(hair);
 const R=(...p)=>rect(b,...p),P=(...p)=>polygon(b,...p),S=(...p)=>line(b,...p);
 // Дальняя нога, подворот и ботинок.
 P(J[0],14,27,21,27,21,37,22,42,21,53,16,53,16,43,14,36);
 P(J[1],16,30,20,30,21,40,19,44,20,51,17,51,17,40);
 P(J[2],19,31,21,33,21,39,20,41,20,37);
 R(17,49,4,2,J[2]); R(16,51,5,4,ink);R(17,53,7,3,ink);R(16,54,9,2,ink);
 R(17,52,4,2,'#553d36');R(20,53,3,1,'#92674c');R(17,54,7,1,'#332836');
 // Ближняя нога. Ступни сдвинуты, чтобы читалась стойка.
 const step=who.step||0;
 P(J[0],10,27,18,28,17,35,15,42,13+step,52,7+step,52,9,41);
 P(J[2],10,29,17,30,15,39,14,42,12+step,51,8+step,51,10,39);
 P(J[3],11,31,16,31,14,39,12,41,14,41,12+step,48,10+step,49,11,43,10,42);
 R(8+step,50,5,2,J[1]);R(8+step,50,5,1,J[3]);
 if(d>0){S(11,38,15,40,J[1]);S(10,41,13,42,J[2]);S(11,32,14,33,J[1]);S(18,39,20,40,J[0])}
 if(d>1){S(12,34,12,37,J[4]);S(11,44,10+step,48,J[4]);R(11,41,2,1,J[4]);R(19,41,2,1,J[3]);S(8+step,49,11+step,48,J[1])}
 R(8+step,52,5,4,ink);R(7+step,53,6,3,ink);R(11+step,54,5,2,ink);
 R(9+step,52,3,2,'#6e4b3b');R(8+step,53,5,2,'#553c34');R(12+step,54,3,1,'#976d50');if(d)R(8+step,54,3,1,'#87674e');
 R(14,6,5,6,L[1]);R(17,8,2,4,L[2]);
 // Пальто и куртка используют общий плечевой пояс.
 if(fem){
  P(A[0],11,21,20,22,23,37,20,38,8,38,8,36);
  P(A[2],11,23,19,23,21,36,11,37,9,36);
  P(A[3],14,24,19,24,21,36,14,36);
  S(18,24,20,36,A[1]);S(11,26,10,34,A[3]);R(10,36,10,1,A[1]);
  if(d){R(18,29,1,1,A[5]);R(19,33,1,1,A[5]);R(21,34,1,2,A[4])}
 }
 P(A[0],11,10,18,10,22,15,21,23,22,29,20,31,10,31,9,28,10,22,9,14);
 P(A[2],12,11,18,11,21,15,20,22,21,29,11,29,10,23,10,13);
 P(A[3],15,12,19,13,21,16,20,24,21,27,18,29,16,26,17,20);
 P(A[1],11,15,15,17,17,23,20,25,18,28,12,27,10,22);
 R(20,16,1,8,A[1]);S(18,12,21,16,A[4]);
 if(!fem){R(11,29,10,1,A[1]);R(12,30,8,1,A[0]);R(17,29,3,1,A[2])}
 else {R(11,24,10,1,A[1]);R(18,25,2,1,A[4]);R(19,29,1,3,A[2]);R(12,29,7,2,A[2])}
 if(d>0){R(18,17,2,1,A[2]);R(19,19,1,3,A[4]);S(17,26,20,23,A[0]);S(17,27,20,24,A[4]);R(19,28,2,1,A[4])}
 if(d>1){R(19,16,2,1,A[4]);R(18,14,1,3,A[5]);R(21,18,1,3,A[3]);R(12,29,3,1,A[3]);R(13,27,3,1,A[2])}
 // Воротник, капюшон и плечевые ремни.
 P(A[1],9,9,13,8,16,10,18,10,19,13,13,14,8,13);
 S(10,9,14,9,A[4]);S(9,10,13,11,A[3]);S(9,12,15,13,A[2]);
 if(d)R(17,11,2,1,A[5]);
 if(bag&&!fem){
  P(D[0],5,14,8,11,11,12,13,18,11,27,5,27,4,24);
  P(D[2],6,14,9,13,11,15,10,25,6,25,5,23);
  R(6,15,3,8,D[3]);R(5,18,5,1,D[0]);R(5,21,5,5,D[1]);R(5,21,5,1,D[4]);R(6,23,3,2,D[2]);
  S(6,14,9,12,D[4]);S(9,13,13,11,D[0]);R(12,11,5,2,D[0]);R(13,11,3,1,D[3]);S(16,12,18,17,D[0]);R(17,16,1,6,D[1]);S(17,22,11,25,D[0]);
  if(d){R(7,18,2,2,'#ab8757');R(6,16,3,1,D[4]);R(5,24,1,1,D[4]);R(17,15,1,1,'#b59879')}
 }
 // Ближняя рука согнута в локте, кисть рядом с карманом.
 P(A[0],12,12,16,13,16,19,19,23,18,26,15,27,10,22,10,17);
 P(A[2],12,13,15,14,15,20,18,23,16,25,11,21,11,15);
 P(A[3],12,13,15,13,15,19,13,21,11,20,12,16);
 S(13,21,16,24,A[3]);S(12,13,14,13,A[4]);R(15,14,1,4,A[4]);R(16,20,1,2,A[4]);
 if(d){S(12,19,14,20,A[1]);S(13,22,15,22,A[4]);R(14,15,1,3,A[4]);R(11,15,1,2,A[2]);S(15,25,18,23,A[1]);R(18,24,1,1,L[3])}
 if(d>1){R(13,14,2,1,A[5]);R(13,16,1,2,A[4]);R(12,18,2,1,A[2]);R(11,20,2,1,A[4]);R(16,23,1,1,A[4]);R(16,25,2,1,A[0])}
 if(fem&&bag){
  S(16,12,10,24,D[0]);S(17,12,11,24,D[3]);R(7,23,7,7,D[0]);R(8,24,5,5,D[3]);R(8,26,5,1,D[1]);R(9,24,4,1,D[4]);R(10,26,1,2,'#e2bd80')
 }
 if(who.scarf||fem){
  let U=ramp(who.scarf||'#e8be76');R(13,9,6,3,U[2]);R(12,9,6,1,U[4]);R(16,11,4,1,U[3]);R(18,12,2,6,U[2]);S(18,12,19,16,U[4])
 }

 if(who.arm){
  P(A[0],12,12,15,12,16,17,15,26,14,29,10,29,10,22);
  P(A[2],12,13,15,13,15,20,14,27,11,27,11,18);
  R(12,14,2,6,A[3]);R(12,22,2,5,A[3]);R(11,27,4,1,A[1]);R(11,29,3,3,L[2]);R(12,29,2,2,L[3]);
  if(d){R(13,13,2,1,A[4]);R(14,15,1,4,A[4]);S(11,20,14,21,A[1]);R(13,23,1,3,A[4]);R(12,28,2,1,A[2])}
  if(who.arm===2){
   S(12,31,10,35,D[0]);S(13,31,15,35,D[0]);
   R(8,34,10,9,D[0]);R(9,35,8,7,D[3]);R(9,35,8,1,D[4]);R(10,36,1,6,D[2]);R(12,36,2,1,D[4])
  }
 }
 // Масштабируем торс от шеи к поясу, сохраняя подошвы на нижней строке.
 g.imageSmoothingEnabled=false;
 const shift=H-9;
 for(let y=6+shift;y<56;y++){
  let sy=y>=30?y:round(6+(y-6-shift)*24/(24-shift));
  let grow=round((build-(fem?.6:0))*(sy<31?1:sy<51?.66:0));
  g.drawImage(body,0,sy,32,1,-grow*2, y,32+grow*4,1)
 }
 const map=heads[H],w=map[0].length,hx=round(17.5-w/2);
 const cc={a:T[0],b:T[3],c:T[4],s:L[3],f:L[5],d:fem?L[2]:L[1],e:L[2],k:'#29212a'};
 if(fem){
  const x=hx-1;
  polygon(g,T[0],x+1,2,x+5,2,x+5,H+3,x+1,H+5,x-2,H+4,x,H-1);
  line(g,x+1,3,x,H+3,T[3]);line(g,x+2,4,x+2,H+2,T[4]);rect(g,x-1,H+2,2,2,T[2])
 }
 for(let y=0;y<H;y++)for(let x=0;x<w;x++){let key=map[y][x];if(cc[key])rect(g,hx+x,y,1,1,cc[key])}
 if(d<1){for(let y=0;y<H;y++)for(let x=0;x<w;x++)if('kef'.includes(map[y][x]))rect(g,hx+x,y,1,1,L[3])}
 if(d>1&&H>=9){rect(g,hx+w-3,H-3,1,1,L[4]);rect(g,hx+2,1,2,1,T[4]);rect(g,hx+3,H-4,1,1,L[3]);if(!fem){rect(g,hx+w-4,H-2,2,1,L[2]);rect(g,hx+w-3,H-1,1,1,L[1])}}
 if(who.cap){
  let B=ramp(who.cap);rect(g,hx+1,0,w-3,2,B[2]);rect(g,hx,1,w-1,2,B[3]);rect(g,hx-1,3,w+1,1,B[0]);rect(g,hx,2,w-2,1,B[4])
 }
 const pix=g.getImageData(0,0,32,56),p=pix.data;
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  let x=(i/4)%32,y=Math.floor(i/128);
  let border=!p[i-1]||!p[i+7]||!p[i-125]||!p[i+131];
  let a=border?[0,.32,.89][edge]:0;
  if(y<H&&x>=17&&y>1)a*=.62;
  let values=tint(p[i],p[i+1],p[i+2],grade,night);
  for(let k=0;k<3;k++){
   let v=values[k]*(1-a)+[15,19,27][k]*a;
   if(d===0)v=round(v/48)*48+5;else if(d===1)v=round(v/20)*20;
   p[i+k]=v;
  }
 }
 g.putImageData(pix,0,0);
 if(who.flip??state.flip){let f=canvas(32,56),ctx=f.getContext('2d');ctx.translate(32,0);ctx.scale(-1,1);ctx.drawImage(out,0,0);return f}
 return out
}
function posed(st,who={},night=0,p=0){
 const src=passenger(st,{...who,flip:false},night), c=canvas(64,56),g=c.getContext('2d');g.imageSmoothingEnabled=false;
 if(p===0)g.drawImage(src,16,0);
 if(p===1){
  g.drawImage(src,0,0,32,31,16,0,32,31);
  for(let y=31;y<56;y++){
   let t=(y-31)/24;
   g.drawImage(src,15,y,12,1,31+Math.round(t*9),y,12,1);
   g.drawImage(src,0,y,15,1,16-Math.round(t*8),y,15,1);
  }
 }
 if(p===2){
  // Same torso, seated with thighs horizontal and shins vertical.
  g.drawImage(src,0,0,32,31,12,10,32,31);
  g.save();g.translate(24,47);g.rotate(-Math.PI/2);g.drawImage(src,8,31,14,12,0,0,14,12);g.restore();
  g.drawImage(src,7,43,19,13,25,43,19,13);
 }
 if(p===3){
  g.save();g.translate(4,56);g.rotate(-Math.PI/2);g.drawImage(src,0,0);g.restore();
  // Align actual opaque bottom to the platform, not the transparent frame.
  const pixels=g.getImageData(0,0,64,56).data;let bottom=0;
  for(let y=0;y<56;y++)for(let x=0;x<64;x++)if(pixels[(y*64+x)*4+3])bottom=y;
  const tmp=canvas(64,56);tmp.getContext('2d').drawImage(c,0,0);g.clearRect(0,0,64,56);g.drawImage(tmp,0,55-bottom);
 }
 if(who.flip??state.flip){let f=canvas(64,56),q=f.getContext('2d');q.translate(64,0);q.scale(-1,1);q.drawImage(c,0,0);return f}return c;
}


export const STYLE = Object.freeze({head:11,build:-1,edge:2,detail:1,grade:2});
export const POSE = Object.freeze({stand:0,walk:1,sit:2,lie:3});
export function generateCharacter(who={}, night=0, build=-1) {
 const sheet=canvas(256,56), g=sheet.getContext('2d');
 g.imageSmoothingEnabled=false;
 for(let i=0;i<4;i++) g.drawImage(posed({...STYLE,build},who,night,i),64*i,0);
 return sheet;
}
