const hoursFormat = new Intl.NumberFormat('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

/** 7.5 -> "7,5" */
export const formatHours = (value: number): string => hoursFormat.format(value);

/** Adds an explicit plus sign for positive values: 1.5 -> "+1,5", -2 -> "-2,0", 0 -> "0,0" */
export const formatSigned = (value: number): string => `${value > 0 ? '+' : ''}${formatHours(value)}`;

/** Time-of-day greeting in Danish. */
export function greetingForHour(hour: number): string {
  if (hour < 5) return 'God nat';
  if (hour < 10) return 'God morgen';
  if (hour < 17) return 'God dag';
  return 'God aften';
}

const dayMonth = new Intl.DateTimeFormat('da-DK', { weekday: 'long', day: 'numeric', month: 'long' });
/** "onsdag den 16. december" */
export const formatDayMonth = (date: Date): string => dayMonth.format(date);

const shortDay = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'short' });
/** "14.–20. dec." style label for a week range. */
export function formatWeekRange(start: Date, end: Date): string {
  const sameMonth = start.getMonth() === end.getMonth();
  const endText = shortDay.format(end);
  return sameMonth ? `${start.getDate()}.–${endText}` : `${shortDay.format(start)} – ${endText}`;
}
