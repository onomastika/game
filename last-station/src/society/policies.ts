import type {GameState,StatChanges} from '../core/types.js';
export function applyPolicies(s:GameState,apply:(d:StatChanges)=>void,lines:string[]):void {
    if (s.flags.labor==='committee') apply({trust:1});
    if (s.flags.engineer) apply({power:1});
    if (s.flags.investigation && s.day===6) {apply({guards:3,trust:2});lines.push('Расследование помогло вернуть часть дисциплины.');}
}
