import { Link } from 'react-router-dom';
import { formatHours } from '../utils/format';

export interface WeekBarDay {
  key: string;
  /** Short label under the bar, e.g. "Man". */
  label: string;
  /** Full name for screen readers, e.g. "mandag". */
  name: string;
  hours: number | null;
  /** "Syg" or "Fri" when the day is marked as such; shown instead of the hours. */
  note?: string;
  isToday: boolean;
  to: string;
}

/** Hours per working day as vertical bars, with a dashed line at the daily target. */
export function WeekBars({ days, dailyTarget }: { days: WeekBarDay[]; dailyTarget: number }) {
  const scaleMax = Math.max(dailyTarget * 1.3, ...days.map((day) => day.hours ?? 0), 1);
  const goal = Math.min(100, (dailyTarget / scaleMax) * 100);
  return (
    <ol className="week-bars" aria-label="Timer pr. dag denne uge">
      {days.map((day) => {
        const height = day.hours === null ? 0 : Math.min(100, (day.hours / scaleMax) * 100);
        const spoken = day.note
          ? day.note.toLowerCase()
          : day.hours === null
            ? 'ikke registreret'
            : `${formatHours(day.hours)} timer`;
        return (
          <li key={day.key}>
            <Link
              to={day.to}
              className={day.isToday ? 'week-bars__day is-today' : 'week-bars__day'}
              aria-label={`${day.name}: ${spoken}`}
            >
              <span className="week-bars__value numeral">
                {day.note ?? (day.hours === null ? '' : formatHours(day.hours))}
              </span>
              <span className="week-bars__col">
                <span className="week-bars__goal" style={{ bottom: `${goal}%` }} />
                <span className="week-bars__fill" style={{ height: `${height}%` }} />
              </span>
              <span className="week-bars__label">{day.label}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
