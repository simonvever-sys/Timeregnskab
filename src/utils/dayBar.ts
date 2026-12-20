/** The day bar shows 05:00–21:00; spans outside that window are clipped. */
export const DAY_BAR_START_MINUTES = 5 * 60;
export const DAY_BAR_END_MINUTES = 21 * 60;
export const DAY_BAR_TICK_HOURS = [6, 12, 18] as const;
const RANGE = DAY_BAR_END_MINUTES - DAY_BAR_START_MINUTES;

/** "08:30" (or "08:30:00") -> 510, invalid -> null */
export function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

const toPercent = (minutes: number) =>
  Math.min(100, Math.max(0, ((minutes - DAY_BAR_START_MINUTES) / RANGE) * 100));

export interface DayBarSpan {
  left: number;
  width: number;
}

/** Position of a start/end pair on the bar, in percent. Null when the pair is invalid or off the bar. */
export function dayBarSpan(start: string, end: string): DayBarSpan | null {
  const from = timeToMinutes(start);
  const to = timeToMinutes(end);
  if (from === null || to === null || to <= from) return null;
  const left = toPercent(from);
  const right = toPercent(to);
  return right > left ? { left, width: right - left } : null;
}

export const tickPosition = (hour: number): number => toPercent(hour * 60);
