export interface Appearance { fem?: boolean; bag?: boolean; coat?: number; skin?: number; hair?: number; pants?: string; flip?: boolean; step?: number; arm?: number; scarf?: string; cap?: string | null; }
export const STYLE: Readonly<{head:11;build:-1;edge:2;detail:1;grade:2}>;
export const POSE: Readonly<{stand:0;walk:1;sit:2;lie:3}>;
export function generateCharacter(who?: Appearance, night?: 0|1, build?: -2|-1|0|1|2): HTMLCanvasElement;
