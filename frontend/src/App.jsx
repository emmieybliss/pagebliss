import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import useAuthStore from '@/store/authStore';

// Pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import BuilderPage from '@/pages/builder/BuilderPage';
import AnalyticsPage from '@/pages/dashboard/AnalyticsPage';
import FormsPage from '@/pages/dashboard/FormsPage';
import BillingPage from '@/pages/dashboard/BillingPage';
import DomainsPage from '@/pages/dashboard/DomainsPage';
import SettingsPage from '@/pages/dashboard/SettingsPage';
import BillingSuccessPage from '@/pages/dashboard/BillingSuccessPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 }
  }
});

// Protected route wrapper
const Protected = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  return isAuthenticated ? children : <Navigate to="/auth/login" replace />;
};

// Public-only route (redirect if logged in)
const PublicOnly = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Auth */}
          <Route path="/auth/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
          <Route path="/auth/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

          {/* Dashboard */}
          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/dashboard/analytics/:pageId" element={<Protected><AnalyticsPage /></Protected>} />
          <Route path="/dashboard/forms/:pageId" element={<Protected><FormsPage /></Protected>} />
          <Route path="/dashboard/billing" element={<Protected><BillingPage /></Protected>} />
          <Route path="/dashboard/billing/success" element={<Protected><BillingSuccessPage /></Protected>} />
          <Route path="/dashboard/domains" element={<Protected><DomainsPage /></Protected>} />
          <Route path="/dashboard/settings" element={<Protected><SettingsPage /></Protected>} />

          {/* Builder */}
          <Route path="/builder/:pageId" element={<Protected><BuilderPage /></Protected>} />

          {/* Root */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1a1a26', color: '#f0f0f8', border: '1px solid rgba(255,255,255,0.1)' },
          duration: 4000
        }}
      />
    </QueryClientProvider>
  );
}
