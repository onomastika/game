export function applyPolicies(s, apply, lines) {
    if (s.flags.labor === 'committee')
        apply({ trust: 1 });
    if (s.flags.engineer)
        apply({ power: 1 });
    if (s.flags.investigation && s.day === 6) {
        apply({ guards: 3, trust: 2 });
        lines.push('Расследование помогло вернуть часть дисциплины.');
    }
}
