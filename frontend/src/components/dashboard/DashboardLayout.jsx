import { NavLink, useNavigate } from 'react-router-dom';
import { Zap, LayoutDashboard, CreditCard, Globe, Settings, LogOut, ChevronRight, Crown } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Pages', end: true },
  { to: '/dashboard/domains', icon: Globe, label: 'Domains' },
  { to: '/dashboard/billing', icon: CreditCard, label: 'Billing' },
  { to: '/dashboard/settings', icon: Settings, label: 'Settings' },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/auth/login');
  };

  const isPro = ['pro', 'business'].includes(user?.plan);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0a0f', fontFamily: "'DM Sans', sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: 240, background: '#0d0d14', borderRight: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 50
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: '1.2rem', color: '#6c63ff' }}>
            <Zap size={20} /> PageBliss
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
              borderRadius: 10, textDecoration: 'none', fontSize: '0.9rem',
              color: isActive ? '#f0f0f8' : '#8888a8',
              background: isActive ? 'rgba(108,99,255,0.12)' : 'transparent',
              fontWeight: isActive ? 500 : 400,
              transition: 'all 0.15s'
            })}>
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>

        {/* Plan badge + user */}
        <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          {!isPro && (
            <NavLink to="/dashboard/billing" style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px',
              borderRadius: 10, background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)',
              textDecoration: 'none', marginBottom: 10, cursor: 'pointer'
            }}>
              <Crown size={15} color="#f5c842" />
              <span style={{ fontSize: '0.82rem', color: '#c0c0d8', flex: 1 }}>Upgrade to Pro</span>
              <ChevronRight size={14} color="#8888a8" />
            </NavLink>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px' }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#6c63ff,#ff6584)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: 700, color: '#fff', flexShrink: 0
            }}>
              {user?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: '0.85rem', color: '#f0f0f8', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.full_name || 'User'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#8888a8', textTransform: 'capitalize' }}>
                {user?.plan || 'free'} plan
              </div>
            </div>
            <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#8888a8', cursor: 'pointer', padding: 4 }}>
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: 240, flex: 1, minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
