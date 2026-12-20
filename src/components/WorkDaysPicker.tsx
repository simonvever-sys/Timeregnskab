const DAYS = [
  [1, 'Man', 'Mandag'],
  [2, 'Tir', 'Tirsdag'],
  [3, 'Ons', 'Onsdag'],
  [4, 'Tor', 'Torsdag'],
  [5, 'Fre', 'Fredag'],
  [6, 'Lør', 'Lørdag'],
  [7, 'Søn', 'Søndag'],
] as const;

export function WorkDaysPicker({ value, onChange }: { value: number[]; onChange: (next: number[]) => void }) {
  const toggle = (day: number) =>
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort((a, b) => a - b));
  return (
    <div className="weekday-chips" role="group" aria-label="Arbejdsdage">
      {DAYS.map(([day, short, long]) => (
        <button
          key={day}
          type="button"
          role="checkbox"
          aria-checked={value.includes(day)}
          aria-label={long}
          className={value.includes(day) ? 'weekday-chip is-selected' : 'weekday-chip'}
          onClick={() => toggle(day)}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
