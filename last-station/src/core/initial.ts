import type {GameState} from './types.js';
export const freshState = (): GameState => ({
  day: 1, step: 0, phase: 'event', pop: 70, food: 40, water: 45, power: 35,
  meds: 8, trust: 55, morale: 52, guards: 44, workers: [5,5,5,3], flags: {},
  journal: [{day: 1, text: 'После катастрофы оставшиеся в живых выбрали временный Совет станции.'}],
  last: null, report: null,
});
