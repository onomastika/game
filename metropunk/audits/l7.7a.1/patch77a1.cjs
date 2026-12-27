const fs=require('fs')
let s=fs.readFileSync(process.argv[2]||'game.html','utf8')
function change(a,b){if(s.split(a).length!==2)throw Error('Anchor missing/ambiguous: '+a.slice(0,100));s=s.replace(a,()=>b)}
const start=s.indexOf('function paintPose(ctx,transform,k,x,y,sign)'),end=s.indexOf('function cl(){',start)
if(start<0||end<0)throw Error('L7.6 integration expected')
s=s.slice(0,start)+fs.readFileSync('pose77-runtime.js','utf8').replace('REST_META',()=>fs.readFileSync('rest77meta.json','utf8'))+s.slice(end)
change('let Ut=[];if(At||It()',`let Ut=[];
const restProjected=new Map;
if(w&&Rt===2)for(const slot of mi){
 const [wx,wy]=Ve[slot],k=viewRest(slot);
 if(k<0||!C(wx,wy,72))continue;
 // The sleeping slot extends 0.75 m toward the free end of the camp row.
 // Visual offset only: simulation coordinates, navigation and selection ID stay intact.
 const rx=restRenderX(wx,k);
 const p=restVisual(k,l(rx,wy),v(rx,wy),fe<0?-1:1);
 p.order={x:rx,y:wy*32,w:p.flat?56:18,d:p.flat?22:12,key:rx*a+wy*32*n};restProjected.set(slot,p)
}
const restInFront=[...restProjected.values()];
function restCover(wx,wy,w,d,width,height){
 const obstacle={x:wx,y:wy*32,w,d,key:wx*a+wy*32*n};
 return restOccluded(restInFront,l(wx,wy),v(wx,wy),width,height,7,p=>ie(p.order,obstacle)<=0)
}
if(At||It()`)
change('Vt($,5,32,13,()=>{if(Ct($,5,0,34,15,4,"#585858")','Vt($,5,32,13,()=>{t.save();if(restCover($,5,32,13,40,82*e))t.globalAlpha*=.25;if(Ct($,5,0,34,15,4,"#585858")')
change('m(-11,-23,22,12,"#1487bc")}t.restore()})}', 'm(-11,-23,22,12,"#1487bc")}t.restore();t.restore()})}')
change('nt&&(t.globalAlpha=.28),Jt(Z,Q,K)','(nt||restCover(K,Z,18,18,25,128*e))&&(t.globalAlpha=.28),Jt(Z,Q,K)')
change('const fk=activeRest(st);if(fk>=0){const flat=fk>=5&&fk<=8,px=l($,K),py=v($,K),sign=fe<0?-1:1;as.push([px-(flat?15:0),py-(flat?sign*8:0),poseH(fk,Z),st,flat?24:14]);Vt($,K,flat?44:18,12,()=>paintPose(t,g,fk,px,py,sign));return}', 'const p=restProjected.get(st);if(p){as.push([p.cx,p.bottom,p.bottom-p.top,st,(p.right-p.left)/2,p]);Vt(p.order.x,K,p.order.w,p.order.d,()=>paintPose(t,g,p));return}')
change('const low=activeRest(Ne)>=5&&activeRest(Ne)<=8;let $=l(M,E)*2-(low?30:0),K=(v(M,E)-(low?fe*8:0)-(gi[Ne]||0)*e)*2;t.beginPath(),t.ellipse($,K,24,6+10*s,0,0,7),t.strokeStyle="#172028",t.lineWidth=6,t.stroke(),t.lineWidth=3,t.strokeStyle="#ffcf71",t.stroke();let Z=K-2*poseH(activeRest(Ne),Ve[Ne][2])-7;t.beginPath(),t.moveTo($,Z),t.lineTo($-10,Z-14),t.lineTo($+10,Z-14)',
`const rp=restProjected.get(Ne);
let $=rp?2*rp.X+rp.sign*rp.sx:l(M,E)*2,K=rp?2*rp.Y+rp.sy:(v(M,E)-(gi[Ne]||0)*e)*2;
t.beginPath(),t.ellipse($,K,rp?rp.rx+5:24,rp?rp.ry+4:6+10*s,rp?rp.sign*rp.angle:0,0,7),t.strokeStyle="#172028",t.lineWidth=6,t.stroke(),t.lineWidth=3,t.strokeStyle="#ffcf71",t.stroke();
let Z=rp?2*rp.top-7:K-2*Ve[Ne][2]-7;const arrowX=rp?2*rp.cx:$;
t.beginPath(),t.moveTo(arrowX,Z),t.lineTo(arrowX-10,Z-14),t.lineTo(arrowX+10,Z-14)`)
change('let T=1/0,t=-1;for(let[u,c,h,r,restRadius=14]of as){let s=Math.hypot((u*ls-Y)/Math.max(10,restRadius*yt),((c-h/2)*ls-p)/Math.max(11,h*yt*.55));s<1.3&&s<T&&(T=s,t=r)}','let t=pickResident(as,Y,p,ls);')
change('if(!w||!mi.includes(st)||!C($,K))return;let nt=', 'if(!w||!mi.includes(st)||(!C($,K)&&!restProjected.has(st)))return;let nt=')
change('he(W/32,V,29+(gi[I]||0),2.3)', 'he(restRenderX(W,viewRest(I))/32,V,29+(gi[I]||0),2)')
change('Integration 0.9.6 · L7.6 ·','Integration 0.9.6 · L7.7a.1 ·')
fs.writeFileSync('game77a1.html',s)
