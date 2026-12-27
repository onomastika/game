// L7.7c: consume the L7.5 pre-baked idle frames. Model state, walk atlas,
// position, facing and approved special rest poses remain authoritative.
const microState=[];
const microProfiles={
 vera:{first:12,entry:[9,15],pause:[40,75],hold:3},
 oleg:{first:18,entry:[12,21],pause:[55,90],hold:4},
 nina:{first:15,entry:[16,28],pause:[44,82],hold:3},
 lev:{first:18,entry:[9,17],pause:[34,63],hold:2},
 ira:{first:26,entry:[15,25],pause:[62,100],hold:4}
};
const microReduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
function microRand(r,min,max){
 r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
 return min+r.seed%(max-min+1)
}
function microDeadline(r,now,entry=false){
 let p=r.profile,range=entry?p.entry:p.pause,at=now+(entry&&r.visits===1?p.first:microRand(r,range[0],range[1]));
 // Avoid starting several independent idle gestures together.
 while(microState.some(q=>q&&q!==r&&q.eligible&&Number.isFinite(q.due)&&Math.abs(q.due-at)<5))at+=4;
 r.due=at
}
function microVisible(){return Rt===2&&yt>=.7&&Do<=2&&!microReduce}
function microUpdate(slot,index,z,moving,restPose){
 const who=He[index].id,profile=microProfiles[who];
 if(!profile)return false;
 let r=microState[slot];
 const allowed=!!Kt&&!moving&&!z&&restPose<0&&Kt.activity(index)==="rest"&&!Kt.people[index].job&&Kt.depot.visit?.i!==index;
 if(!allowed){
  if(!r?.eligible)return false;
  r.eligible=false;r.code=0;r.phase=-1;r.due=Infinity;r.start=Infinity;
  return true
 }
 const now=Kt.minute;
 if(!r)r=microState[slot]={profile,who,seed:((slot+11)*2246822519+(Se.site==="right"?1013904223:0))>>>0,eligible:false,code:0,phase:-1,due:Infinity,start:Infinity,visits:0,count:0,side:0};
 const old=r.code;
 if(!r.eligible){
  r.eligible=true;r.phase=-1;r.code=0;r.start=Infinity;
  r.visits++;microDeadline(r,now,true);
  return true
 }
 if(r.phase<0){
  if(now<r.due)return false;
  // A large time skip does not replay an expired gesture.
  if(now-r.due>2){microDeadline(r,now);return false}
  r.count++;r.side=1-r.side;r.bag=who==="nina"&&r.count%3===0;
  r.start=now;r.due=Infinity;r.phase=0;
 }
 const age=now-r.start,h=profile.hold;
 // Short entry, long hold, short exit. Entire frames, never a rotated head.
 let code=0,phase=-1;
 if(who==="nina"){
  if(r.bag){
   const seq=[7,8,9,10,10,9,8,7];
   if(age<seq.length){phase=age;code=seq[age]}
  }else if(age<h+4){
   phase=age;
   const offset=r.side?3:0;
   code=offset+(age===0||age===h+3?1:age===1||age===h+2?2:3)
  }
 }else if(age<h+2){phase=age;code=r.side?2:1}
 r.phase=phase;r.code=code;
 if(phase<0){r.start=Infinity;microDeadline(r,now)}
 return old!==code&&microVisible()
}
function microCell(slot,d,details=microVisible()){
 const r=microState[slot];
 if(!r?.eligible||!Re.micro77||Rt!==2||Fs.has(slot)||gi[slot]||activeRest(slot)>=0)return -1;
 let code=details?r.code:0;
 if(code>=7){
  if(d===2)return MICRO_ART.special[code-7];
  // Special hand/handbag frames exist only for direction 2.
  // Other directions reuse the generic weight transfer, never mirror the bag.
  code=[1,2,3,3][code-7]+(r.side?3:0)
 }
 return MICRO_ART.map[r.who]?.[d]?.[code]??-1
}
function paintMicro(ctx,slot,actor,d){
 const id=microCell(slot,d);
 if(id<0)return false;
 const [x,y,w,h,l,t]=MICRO_ART.rect[id];
 ctx.drawImage(Re.micro77,x,y,w,h,l-actor.origin[0],t-actor.origin[1],w,h);
 return true
}
