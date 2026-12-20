import type { Flags, GameState, StatChanges } from '../core/types.js';

/** Stable identifiers for the existing social policies (not additional save fields). */
export type PolicyId = 'labor-committee' | 'engineering-support' | 'investigation';

type PolicyState = Readonly<Pick<GameState, 'day'>> & { readonly flags: Readonly<Flags> };

interface PolicyRule {
  readonly id: PolicyId;
  readonly title: string;
  readonly active: (state: PolicyState) => boolean;
  readonly delta: Readonly<StatChanges>;
  readonly report?: string;
}

/** A requested effect, before the core applies resource limits. */
export interface PolicyEffect {
  readonly id: PolicyId;
  readonly title: string;
  readonly delta: StatChanges;
  readonly report?: string;
}

// Order is part of the simulation: keep effects sequential so the core applies
// its resource caps after each policy, exactly as in the original campaign.
const RULES: readonly PolicyRule[] = [
  {
    id: 'labor-committee',
    title: 'Рабочий комитет',
    active: state => state.flags.labor === 'committee',
    delta: { trust: 1 },
  },
  {
    id: 'engineering-support',
    title: 'Поддержка инженера',
    active: state => Boolean(state.flags.engineer),
    delta: { power: 1 },
  },
  {
    id: 'investigation',
    title: 'Итоги расследования',
    active: state => Boolean(state.flags.investigation) && state.day === 6,
    delta: { guards: 3, trust: 2 },
    report: 'Расследование помогло вернуть часть дисциплины.',
  },
];

function effectFor(rule: PolicyRule, state: PolicyState): PolicyEffect | undefined {
  if (!rule.active(state)) return;
  // Callers always receive their own delta object, not mutable registry data.
  return { id: rule.id, title: rule.title, delta: { ...rule.delta }, report: rule.report };
}

/** Read-only projection of today's policy effects, for diagnostics or future UI. */
export function previewPolicyEffects(state: PolicyState): PolicyEffect[] {
  const effects: PolicyEffect[] = [];
  for (const rule of RULES) {
    const effect = effectFor(rule, state);
    if (effect) effects.push(effect);
  }
  return effects;
}

export function applyPolicies(s: GameState, apply: (d: StatChanges) => void, lines: string[]): void {
  for (const rule of RULES) {
    const effect = effectFor(rule, s);
    if (!effect) continue;
    apply(effect.delta);
    if (effect.report) lines.push(effect.report);
  }
}
