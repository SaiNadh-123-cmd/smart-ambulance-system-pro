import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import './App.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/common/Navbar';
import { LoadingScreen } from './components/common/LoadingScreen';

// Lazy-loaded pages
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const DriverLogin = React.lazy(() => import('./pages/driver/DriverLogin'));
const DriverDashboard = React.lazy(() => import('./pages/driver/DriverDashboard'));
const EmergencySession = React.lazy(() => import('./pages/driver/EmergencySession'));
const PoliceLogin = React.lazy(() => import('./pages/police/PoliceLogin'));
const PoliceDashboard = React.lazy(() => import('./pages/police/PoliceDashboard'));
const EmergencyDetail = React.lazy(() => import('./pages/police/EmergencyDetail'));
const Reports = React.lazy(() => import('./pages/police/Reports'));

// Route guards
function RequireDriver({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated || role !== 'driver') return <Navigate to="/driver/login" replace />;
  return <>{children}</>;
}

function RequirePolice({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated || role !== 'police') return <Navigate to="/police/login" replace />;
  return <>{children}</>;
}

function RedirectIfAuth() {
  const { isAuthenticated, role } = useAuth();
  if (isAuthenticated) return <Navigate to={role === 'driver' ? '/driver' : '/police'} replace />;
  return <LandingPage />;
}

function AppShell() {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="page-content">
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            {/* Landing */}
            <Route path="/" element={<RedirectIfAuth />} />

            {/* Driver routes */}
            <Route path="/driver/login" element={<DriverLogin />} />
            <Route path="/driver" element={<RequireDriver><DriverDashboard /></RequireDriver>} />
            <Route path="/driver/emergency" element={<RequireDriver><EmergencySession /></RequireDriver>} />

            {/* Police routes */}
            <Route path="/police/login" element={<PoliceLogin />} />
            <Route path="/police" element={<RequirePolice><PoliceDashboard /></RequirePolice>} />
            <Route path="/police/emergency/:sessionId" element={<RequirePolice><EmergencyDetail /></RequirePolice>} />
            <Route path="/police/reports" element={<RequirePolice><Reports /></RequirePolice>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
