import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, Clock3, Home, Settings } from 'lucide-react';
import './layout.css';
import { useReminderScheduler } from '../hooks/useReminderScheduler';
import { NetworkStatus } from './NetworkStatus';
import { InstallGuide } from './InstallGuide';

const navigation = [
  { to: '/', label: 'Forside', icon: Home, end: true },
  { to: '/register', label: 'Registrer', icon: Clock3 },
  { to: '/hours', label: 'Timer', icon: CalendarDays },
  { to: '/reports', label: 'Rapporter', icon: BarChart3 },
  { to: '/settings', label: 'Indstillinger', icon: Settings },
];

export function Layout() {
  useReminderScheduler();
  return <div className="app-shell"><NetworkStatus />
    <header className="topbar"><div className="brand"><span className="brand-mark">◷</span><span>Timeregnskab</span></div><span className="status-pill"><span className="status-dot" /> Klar til registrering</span></header>
    <main className="main-content"><InstallGuide /><Outlet /></main>
    <nav className="bottom-nav" aria-label="Hovednavigation">{navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}><Icon size={21} strokeWidth={1.9} /><span>{label}</span></NavLink>)}</nav>
  </div>;
}
