/** Calculates the full elapsed time between the registered start and end times. */
export function calculateWorkHours(startTime: string, endTime: string): number {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null) throw new Error('Ugyldigt tidsformat. Brug HH:mm.');
  if (end < start) throw new Error('Sluttid skal være efter starttid.');
  return (end - start) / 60;
}

function toMinutes(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
