import { forecast } from './rules.js';
export function settleEconomy(s, apply, log) {
    const { foodIncome, waterIncome, powerIncome, eat, drink, burn, clinic } = forecast(s);
    apply({ food: foodIncome - eat, water: waterIncome - drink, power: powerIncome - burn, morale: -1 });
    const lines = [`Поисковики принесли ${foodIncome} ед. еды, фильтровальщики — ${waterIncome} ед. воды, генераторы дали ${powerIncome} ед. энергии.`, `На содержание станции потрачено ${eat} ед. еды, ${drink} ед. воды и ${burn} ед. энергии.`];
    let extra = 'Станция готовится к новому дню.';
    if (s.food === 0) {
        apply({ morale: -9, trust: -7, pop: -2 });
        extra = 'Голод унёс две жизни. На кухне почти пусто.';
        log('Голод: двое жителей погибли.', true);
    }
    if (s.water === 0) {
        apply({ morale: -9, trust: -7, pop: -2 });
        extra = 'Недостаток воды унёс две жизни.';
        log('Недостаток воды: погибли двое жителей.', true);
    }
    if (s.power === 0) {
        apply({ morale: -7, trust: -5 });
        extra = 'Станция погрузилась во тьму. Фильтрация и медицинские приборы под угрозой.';
        log('Аварийное отключение электричества.', true);
    }
    if (s.day >= 4 && s.day <= 6 && clinic < 2) {
        apply({ pop: -2, morale: -4 });
        extra = 'Недостаток медиков: болезнь унесла две жизни.';
        log('Медпункт не справляется с нагрузкой.', true);
    }
    return { lines, extra };
}
