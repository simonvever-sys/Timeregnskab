import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { ACCENT_COLORS, type ThemePreference } from '../utils/appearance';

const THEMES = [
  ['light', 'Lys', Sun],
  ['dark', 'Mørk', Moon],
  ['system', 'Automatisk', Monitor],
] as const;

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (next: ThemePreference) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Tema">
      {THEMES.map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          className={value === id ? 'segmented__item is-selected' : 'segmented__item'}
          onClick={() => onChange(id)}
        >
          <Icon size={17} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

export function AccentPicker({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Accentfarve">
      {ACCENT_COLORS.map(({ label, value: color }) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={label}
          title={label}
          className={value === color ? 'swatch is-selected' : 'swatch'}
          style={{ background: color }}
          onClick={() => onChange(color)}
        >
          {value === color && <Check size={18} strokeWidth={3} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
