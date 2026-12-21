import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, Clock3, Home, Settings } from 'lucide-react';
import './layout.css';
import { useReminderScheduler } from '../hooks/useReminderScheduler';
import { BrandMark } from './Logo';
import { NetworkStatus } from './NetworkStatus';
import { InstallGuide } from './InstallGuide';
import { UpdateBanner } from './UpdateBanner';
import { WorkplaceSwitcher } from './WorkplaceSwitcher';

// "Registrer" sits in the middle: it is the action used every single day, so it gets the easiest thumb position.
const navigation = [
  { to: '/', label: 'Forside', icon: Home, end: true },
  { to: '/hours', label: 'Timer', icon: CalendarDays },
  { to: '/register', label: 'Registrer', icon: Clock3, primary: true },
  { to: '/reports', label: 'Rapporter', icon: BarChart3 },
  { to: '/settings', label: 'Indstillinger', icon: Settings },
];

export function Layout() {
  useReminderScheduler();
  return (
    <div className="app-shell">
      <NetworkStatus />
      <UpdateBanner />
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="Timeregnskab, forside">
          <BrandMark />
          <span>Timeregnskab</span>
        </NavLink>
        <WorkplaceSwitcher />
        <nav className="main-nav" aria-label="Hovednavigation">
          {navigation.map(({ to, label, icon: Icon, end, primary }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                ['nav-item', primary ? 'nav-item--primary' : '', isActive ? 'is-active' : '']
                  .filter(Boolean)
                  .join(' ')
              }
            >
              <span className="nav-item__icon">
                <Icon size={primary ? 22 : 21} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="nav-item__label">{label}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="main-content">
        <InstallGuide />
        <Outlet />
      </main>
    </div>
  );
}
