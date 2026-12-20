import type {Metric} from './types.js';
export const MAX_WORKERS = 18;
export const RESOURCE_META: Record<Metric, readonly [string, string]> = {
  food: ['▣', 'Еда'], water: ['◈', 'Вода'], power: ['ϟ', 'Энергия'], meds: ['✚', 'Лекарства'],
  pop: ['♟', 'Жители'], trust: ['✦', 'Доверие'], morale: ['♥', 'Дух'], guards: ['◉','Безопасность'],
};
export const WORK_DEFS = [
  ['🔦','Поиск припасов','Приносят пищу и находки из тоннелей.'],
  ['◈','Фильтрация','Обеспечивают станцию чистой водой.'],
  ['ϟ','Электростанция','Поддерживают генераторы и освещение.'],
  ['✚','Медпункт','Снижают риск болезней и потерь.'],
] as const;
export const metricKeys = Object.keys(RESOURCE_META) as Metric[];
export const clamp = (v: number, lo = 0, hi = 100): number => Math.max(lo, Math.min(hi, v));
export function metricMax(k: Metric): number { return k==='pop'?140:k==='meds'?35:100; }
