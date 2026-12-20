// Presentation-only timeline. All times are seconds, coordinates are scene pixels.
// No simulation state, DOM or Phaser dependency.
export const clamp = (v:number,lo=0,hi=1):number => Math.max(lo,Math.min(hi,v));
export const ease = (t:number):number => {t=clamp(t);return t*t*(3-2*t);};
export const TRAIN_CYCLE=34;

export interface TrainMotion {
  phase:number;
  x:number;
  open:number;
  stopped:boolean;
  status:string;
}
export function trainMotion(time:number, reducedMotion=false):TrainMotion {
  if(reducedMotion)return {phase:12,x:19,open:1,stopped:true,status:'СТОЯНКА СОСТАВА'};
  const phase=((time%TRAIN_CYCLE)+TRAIN_CYCLE)%TRAIN_CYCLE;
  if(phase<7)return {phase,x:-615+634*ease(phase/7),open:0,stopped:false,status:'ПРИБЫТИЕ СОСТАВА'};
  if(phase>=26)return {phase,x:19+690*ease((phase-26)/8),open:0,stopped:false,status:'ОТПРАВЛЕНИЕ СОСТАВА'};
  const open=phase<9?ease((phase-7)/2):phase>=23?ease((26-phase)/3):1;
  return {phase,x:19,open,stopped:true,status:phase<9?'ОТКРЫТИЕ ДВЕРЕЙ':phase<23?'ПОСАДКА И ВЫСАДКА':'ЗАКРЫТИЕ ДВЕРЕЙ'};
}

export interface PlatformPassenger {
  x:number;
  foot:number;
  seed:number;
  scale:number;
  direction:number;
  walking:boolean;
}
// Each route has a lateral platform leg and a separate doorway leg. The
// latter is aligned to the opening until both feet reach the platform lane.
const DOORS=[123,317,511];
const CABIN_FOOT=230;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

export function doorwayPassengers(phase:number):PlatformPassenger[] {
  const travelers:PlatformPassenger[]=[];
  // No doorway activity during opening, closing or movement of the train.
  if(phase<9||phase>=23)return travelers;
  for(let i=0;i<5;i++){
    const door=DOORS[i%3];
    const direction=door<320?-1:1;
    const edge=direction>0?660:-20;
    // Separate the departing and arriving streams in depth.
    const outLane=258+(i%2)*3;
    const inLane=267+(i%2)*3;
    const begin=9.15+i*.55, threshold=begin+1.15, end=threshold+5.7+(i%3)*.35;
    if(phase>=begin&&phase<end){
      const crossing=phase<threshold;
      const p=ease(crossing?(phase-begin)/(threshold-begin):(phase-threshold)/(end-threshold));
      travelers.push({
        x:crossing?door:lerp(door,edge,p),
        foot:crossing?lerp(CABIN_FOOT,outLane,p):outLane,
        seed:20+i,scale:crossing?lerp(.82,.93,p):.93,
        direction,walking:true
      });
    }
    const enter=13.5+i*.42, reach=20.2+i*.28, arrive=reach+1.15;
    if(phase>=enter&&phase<arrive){
      const crossing=phase>=reach;
      const p=ease(crossing?(phase-reach)/(arrive-reach):(phase-enter)/(reach-enter));
      travelers.push({
        x:crossing?door:lerp(edge,door,p),
        foot:crossing?lerp(inLane,CABIN_FOOT,p):inLane,
        seed:33+i,scale:crossing?lerp(.99,.82,p):.99,
        direction:-direction,walking:true
      });
    }
  }
  return travelers;
}

// Fade the traveler into/out of the dark cabin, not at a visible screen edge.
export function doorwayVisibility(foot:number):number {
  return ease((foot-CABIN_FOOT)/15);
}
