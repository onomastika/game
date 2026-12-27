// L7.7b: the simulation owns activity and position. These records only select
// pre-baked visual frames on entry, exit, or a deadline in simulation minutes.
const restFrames=[],restHomes=[],restRoutine=[];
const restProfiles={
 vera:{left:[2,-1],right:[0,1,-1,1,0,-1],first:34},
 oleg:{left:[10,-1],right:[10,-1],first:51},
 lev:{left:[5,4,7,4,6,4,8,4],right:[6,4,8,4,5,4,7,4],first:83},
 ira:{left:[11,-1],right:[11,-1],first:68}
};
function restSeed(slot){return ((slot+1)*2654435761+(Se.site==="right"?1013904223:0))>>>0}
function restRange(r,lo,hi){
 r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
 return lo+r.seed%(hi-lo+1)
}
function restDuration(who,k,r,index){
 let range;
 if(who==="lev")range=k===4?[24,40]:[55,88];
 else if(who==="vera")range=k===-1?[18,32]:[35,60];
 else if(who==="oleg")range=k===-1?[25,43]:[45,73];
 else range=k===-1?[29,53]:[60,95];
 // H is existing health, not a new fatigue counter. Weak characters
 // hold their comfortable low pose longer; model resources are read-only.
 const H=Kt.people[index].state?.H;
 const extra=Number.isFinite(H)&&H<25&&k>=0&&((who==="lev"&&k>=5)||(who==="vera"&&k<=2))?12:0;
 return restRange(r,range[0]+extra,range[1]+extra)
}
function scheduleRest(slot,r,now,delay){
 let at=now+delay;
 // Tiny separation, evaluated only when assigning a new deadline.
 // No shared clock/tick for gestures; never replay skipped poses.
 while(restRoutine.some((q,i)=>i!==slot&&q&&Number.isFinite(q.due)&&Math.abs(q.due-at)<3))at+=3;
 r.due=at
}
function chooseRest(slot,index,x,y,z,moving=false){
 let r=restRoutine[slot];
 const who=He[index].id,profile=restProfiles[who];
 if(!profile)return -1; // Nina retains her existing original stance.
 if(!Kt||z||moving||Kt.activity(index)!=="rest"||Kt.people[index].job||Kt.depot.visit?.i===index){
  if(r){r.mode=null;r.due=Infinity}
  return -1
 }
 if(!r)r=restRoutine[slot]={seed:restSeed(slot),mode:null,cursor:-1,pose:-1,due:Infinity,x:NaN,y:NaN};
 const home=restHomes[slot],atHome=home&&Math.abs(x-home.x)<1&&Math.abs(y-home.y)<.03;
 const mode=atHome?Se.site:"away",now=Kt.minute;
 if(r.mode!==mode||Math.abs(x-r.x)>.1||Math.abs(y-r.y)>.005){
  r.mode=mode;r.x=x;r.y=y;
  if(!atHome){
   // A rest outside the designated home spot may only use a supported
   // column pose. Free-standing is the safe default.
   const near=(who==="vera"||who==="lev")&&Zt.columns.some(col=>Math.abs(Ei(col.x)-x)<5&&Math.abs((y-col.y)*32-21)<4);
   r.pose=near?(who==="vera"?3:9):-1;r.due=Infinity;return r.pose
  }
  const cycle=profile[mode],first=r.cursor<0;
  r.cursor=(r.cursor+1)%cycle.length;r.pose=cycle[r.cursor];
  scheduleRest(slot,r,now,first?profile.first:restDuration(who,r.pose,r,index));
  return r.pose
 }
 if(!atHome||now<r.due)return r.pose;
 const cycle=profile[mode];
 r.cursor=(r.cursor+1)%cycle.length;r.pose=cycle[r.cursor];
 scheduleRest(slot,r,now,restDuration(who,r.pose,r,index));
 return r.pose
}
