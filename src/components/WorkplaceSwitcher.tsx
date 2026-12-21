import { Check, ChevronDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Shows which employer the app is working in, and switches between them with one tap. */
export function WorkplaceSwitcher() {
  const { workplaces, activeWorkplace, setActiveWorkplace } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!activeWorkplace) return null;
  return (
    <div className="switcher" ref={root}>
      <button
        type="button"
        className="switcher__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Arbejdsgiver: ${activeWorkplace.name}. Skift arbejdsgiver`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="job-dot" style={{ background: activeWorkplace.accent_color }} aria-hidden="true" />
        <span className="switcher__name">{activeWorkplace.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="switcher__menu" role="menu" aria-label="Arbejdsgivere">
          {workplaces.map((w) => (
            <button
              key={w.id}
              type="button"
              role="menuitemradio"
              aria-checked={w.id === activeWorkplace.id}
              className="switcher__item"
              onClick={() => {
                setActiveWorkplace(w.id);
                setOpen(false);
              }}
            >
              <span className="job-dot" style={{ background: w.accent_color }} aria-hidden="true" />
              <span className="switcher__name">{w.name}</span>
              {w.id === activeWorkplace.id && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
          <Link
            to="/settings"
            className="switcher__item switcher__add"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <Plus size={16} aria-hidden="true" /> Tilføj arbejdsgiver
          </Link>
        </div>
      )}
    </div>
  );
}
