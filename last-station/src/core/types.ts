export type Metric = 'food' | 'water' | 'power' | 'meds' | 'pop' | 'trust' | 'morale' | 'guards';
export type Phase = 'event' | 'aftermath' | 'dawn' | 'end';
export type Flags = Record<string, string | boolean | undefined>;
export type StatChanges = Partial<Record<Metric, number>>;
export interface JournalEntry {day: number; text: string; bad?: boolean;}
export interface ChoiceOutcome {text: string; add: StatChanges; flags: Flags; follow: string;}
export type Choice = readonly [label: string, preview: string, outcome: ChoiceOutcome];
export interface GameEvent {id: string;who: string; role: string; title: string; desc: string | ((state: GameState) => string); choices: Choice[];}
export interface GameState {
  day: number; step: number; phase: Phase;
  pop: number; food: number; water: number; power: number; meds: number;
  trust: number; morale: number; guards: number;
  workers: number[]; flags: Flags; journal: JournalEntry[];
  last: {text: string; deltas: StatChanges; follow: string} | null;
  report: {text: string; extra: string; deltas: StatChanges} | null;
}
