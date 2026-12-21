import type { DayType } from '../types';

/** Danish label for a sick day or a day off; null for a normal workday. */
export function absenceLabel(dayType: DayType): string | null {
  if (dayType === 'sick') return 'Syg';
  if (dayType === 'off') return 'Fri';
  return null;
}
