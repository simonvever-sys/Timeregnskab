import { Outlet } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { MadeBy } from '../components/MadeBy';
export function AuthLayout() {
  return (
    <main className="auth-shell">
      <Logo />
      <div className="auth-panel">
        <Outlet />
      </div>
      <p className="auth-footer">En enkel måde at holde styr på din arbejdsdag.</p>
      <MadeBy />
    </main>
  );
}
