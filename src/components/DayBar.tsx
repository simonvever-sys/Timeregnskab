import { DAY_BAR_TICK_HOURS, dayBarSpan, tickPosition } from '../utils/dayBar';

interface DayBarProps {
  /** Worked span. Shown as a solid bar. */
  start?: string;
  end?: string;
  /** Expected span (e.g. the usual hours). Shown as an outline behind the bar. */
  planStart?: string;
  planEnd?: string;
  compact?: boolean;
  showTicks?: boolean;
}

/** A day as a horizontal timeline (05–21) with the worked time filled in. */
export function DayBar({ start, end, planStart, planEnd, compact = false, showTicks = false }: DayBarProps) {
  const span = start && end ? dayBarSpan(start, end) : null;
  const plan = planStart && planEnd ? dayBarSpan(planStart, planEnd) : null;
  const label = span
    ? `Arbejdstid ${start} til ${end}`
    : plan
      ? `Forventet ${planStart} til ${planEnd}`
      : 'Ingen arbejdstid';
  return (
    <div className={compact ? 'day-bar day-bar--compact' : 'day-bar'} role="img" aria-label={label}>
      <div className="day-bar__track">
        {plan && (
          <span className="day-bar__plan" style={{ left: `${plan.left}%`, width: `${plan.width}%` }} />
        )}
        {span && (
          <span className="day-bar__fill" style={{ left: `${span.left}%`, width: `${span.width}%` }} />
        )}
      </div>
      {showTicks && (
        <div className="day-bar__ticks" aria-hidden="true">
          {DAY_BAR_TICK_HOURS.map((hour) => (
            <span key={hour} style={{ left: `${tickPosition(hour)}%` }}>
              {String(hour).padStart(2, '0')}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
