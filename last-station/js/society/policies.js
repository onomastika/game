// Order is part of the simulation: keep effects sequential so the core applies
// its resource caps after each policy, exactly as in the original campaign.
const RULES = [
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
function effectFor(rule, state) {
    if (!rule.active(state))
        return;
    // Callers always receive their own delta object, not mutable registry data.
    return { id: rule.id, title: rule.title, delta: { ...rule.delta }, report: rule.report };
}
/** Read-only projection of today's policy effects, for diagnostics or future UI. */
export function previewPolicyEffects(state) {
    const effects = [];
    for (const rule of RULES) {
        const effect = effectFor(rule, state);
        if (effect)
            effects.push(effect);
    }
    return effects;
}
export function applyPolicies(s, apply, lines) {
    for (const rule of RULES) {
        const effect = effectFor(rule, s);
        if (!effect)
            continue;
        apply(effect.delta);
        if (effect.report)
            lines.push(effect.report);
    }
}
