// Periodic through-service. Adjacent stations are only scenery.
export const cycle=160
export function service(ms:number,near:boolean){
 const direction=near?1:-1
 const phase=(ms/1000+(near?82:63))%cycle
 const elapsed=(phase+cycle-90)%cycle
 const stop=phase>=70&&phase<90
 const time=stop?0:phase<70?70-phase:phase-90
 const speed=Math.min(20,time)
 const distance=time<=20?time*time/2:20*time-200
 const position=distance===0?0:direction*(phase<70?-distance:distance)
 const state=stop?'Стоянка':time>=20?'В пути':phase<70?'Торможение':'Разгон'
 return {position,speed,elapsed,state,wait:stop?Math.ceil(90-phase):0}
}
