import { forecast, metricMax } from './rules.js';
export function settleEconomy(s, apply, log) {
    const { foodIncome, waterIncome, powerIncome, eat, drink, burn, clinic } = forecast(s);
    // Consumption is limited by available stock. Keep the existing net settlement
    // and crisis thresholds, but never claim that absent supplies were consumed.
    const consumedFood = Math.min(eat, s.food + foodIncome);
    const consumedWater = Math.min(drink, s.water + waterIncome);
    const consumedPower = Math.min(burn, s.power + powerIncome);
    const initialStocks = { food: s.food, water: s.water, power: s.power };
    apply({ food: foodIncome - eat, water: waterIncome - drink, power: powerIncome - burn, morale: -1 });
    const lines = [
        `Поисковики принесли ${foodIncome} ед. еды, фильтровальщики — ${waterIncome} ед. воды, генераторы дали ${powerIncome} ед. энергии.`,
        `На содержание станции потрачено ${consumedFood} ед. еды, ${consumedWater} ед. воды и ${consumedPower} ед. энергии.`,
    ];
    const shortages = [];
    if (consumedFood < eat)
        shortages.push(`еда: ${eat - consumedFood}`);
    if (consumedWater < drink)
        shortages.push(`вода: ${drink - consumedWater}`);
    if (consumedPower < burn)
        shortages.push(`энергия: ${burn - consumedPower}`);
    if (shortages.length)
        lines.push(`Не хватило ресурсов (ед.): ${shortages.join('; ')}.`);
    // Distinguish unmet demand from an exactly exhausted reserve, and explain
    // production lost to storage limits after consumption (existing net clamp).
    const exhausted = [];
    const overflow = [];
    for (const [key, label, available, demand] of [
        ['food', 'еда', s.food, eat],
        ['water', 'вода', s.water, drink],
        ['power', 'энергия', s.power, burn],
    ]) {
        const income = key === 'food' ? foodIncome : key === 'water' ? waterIncome : powerIncome;
        const consumed = key === 'food' ? consumedFood : key === 'water' ? consumedWater : consumedPower;
        if (available === 0 && consumed === demand)
            exhausted.push(label);
        const lost = Math.max(0, initialStocks[key] + income - demand - metricMax(key));
        if (lost > 0)
            overflow.push(`${label}: ${lost}`);
    }
    if (exhausted.length)
        lines.push(`Потребности покрыты, но запас исчерпан: ${exhausted.join('; ')}.`);
    if (overflow.length)
        lines.push(`Не поместилось в хранилища (ед.): ${overflow.join('; ')}.`);
    // Multiple shortages used to overwrite each other's report. Accumulate them
    // in the same order the penalties are applied and reflect actual losses.
    const crises = [];
    function lossText(lost, normal, single, none) {
        return lost === 2 ? normal : lost === 1 ? single : none;
    }
    if (s.food === 0) {
        const before = s.pop;
        apply({ morale: -9, trust: -7, pop: -2 });
        const lost = before - s.pop;
        crises.push(lossText(lost, 'Голод унёс две жизни. На кухне почти пусто.', 'Голод унёс одну жизнь. На кухне почти пусто.', 'На кухне почти пусто. Новых потерь от голода нет.'));
        log(lossText(lost, 'Голод: двое жителей погибли.', 'Голод: один житель погиб.', 'Голод: новых потерь нет.'), true);
    }
    if (s.water === 0) {
        const before = s.pop;
        apply({ morale: -9, trust: -7, pop: -2 });
        const lost = before - s.pop;
        crises.push(lossText(lost, 'Недостаток воды унёс две жизни.', 'Недостаток воды унёс одну жизнь.', 'Вода закончилась. Новых потерь нет.'));
        log(lossText(lost, 'Недостаток воды: погибли двое жителей.', 'Недостаток воды: погиб один житель.', 'Недостаток воды: новых потерь нет.'), true);
    }
    if (s.power === 0) {
        apply({ morale: -7, trust: -5 });
        crises.push('Станция погрузилась во тьму. Фильтрация и медицинские приборы под угрозой.');
        log('Аварийное отключение электричества.', true);
    }
    if (s.day >= 4 && s.day <= 6 && clinic < 2) {
        const before = s.pop;
        apply({ pop: -2, morale: -4 });
        crises.push(lossText(before - s.pop, 'Недостаток медиков: болезнь унесла две жизни.', 'Недостаток медиков: болезнь унесла одну жизнь.', 'Недостаток медиков: новых потерь нет.'));
        log('Медпункт не справляется с нагрузкой.', true);
    }
    return { lines, extra: crises.join(' ') || 'Станция готовится к новому дню.' };
}
