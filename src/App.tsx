import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './styles/tokens.css';
import './styles/base.css';
import './styles/forms.css';
import './styles/auth.css';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, PublicRoute, SetupRoute } from './components/RouteGuards';
import { Layout } from './components/Layout';
import { AuthLayout } from './pages/AuthLayout';
import { Login } from './pages/Login';
import { RegisterAccount } from './pages/RegisterAccount';
import { ForgotPassword } from './pages/ForgotPassword';
import { UpdatePassword } from './pages/UpdatePassword';
import { SetupWizard } from './pages/SetupWizard';
import { Dashboard } from './pages/Dashboard';
import { RegisterHours } from './pages/RegisterHours';
import { Hours } from './pages/Hours';
import { Reports } from './pages/Reports';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { Settings } from './pages/Settings';
import { Manual } from './pages/Manual';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/update-password" element={<UpdatePassword />} />
          </Route>
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register-account" element={<RegisterAccount />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
          </Route>
          <Route element={<SetupRoute />}>
            <Route path="/setup" element={<SetupWizard />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/register" element={<RegisterHours />} />
              <Route path="/hours" element={<Hours />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/manual" element={<Manual />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
