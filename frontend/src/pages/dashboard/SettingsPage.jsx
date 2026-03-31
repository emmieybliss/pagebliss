// SettingsPage.jsx
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export function SettingsPage() {
  const { user, fetchMe } = useAuthStore();
  const [form, setForm] = useState({ full_name: user?.full_name || '', avatar_url: user?.avatar_url || '' });

  const update = useMutation({
    mutationFn: (data) => api.patch('/auth/me', data),
    onSuccess: () => { toast.success('Profile updated'); fetchMe(); },
    onError: () => toast.error('Update failed')
  });

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 600 }}>
        <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 32px' }}>Settings</h1>

        <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '28px 32px', marginBottom: 24 }}>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: '1rem', margin: '0 0 24px' }}>Profile</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[
              { label: 'Full Name', key: 'full_name', type: 'text' },
              { label: 'Avatar URL', key: 'avatar_url', type: 'text', placeholder: 'https://...' }
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label style={{ fontSize: '0.82rem', color: '#c0c0d8', display: 'block', marginBottom: 6 }}>{label}</label>
                <input
                  type={type} value={form[key]} placeholder={placeholder}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '11px 14px', color: '#f0f0f8', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
            ))}
            <div>
              <label style={{ fontSize: '0.82rem', color: '#c0c0d8', display: 'block', marginBottom: 6 }}>Email</label>
              <input type="email" value={user?.email || ''} disabled style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '11px 14px', color: '#8888a8', fontFamily: 'inherit', boxSizing: 'border-box' }} />
            </div>
            <button
              onClick={() => update.mutate(form)}
              disabled={update.isPending}
              style={{ padding: '12px', background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, marginTop: 4 }}
            >
              {update.isPending ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>

        <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '28px 32px' }}>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: '1rem', margin: '0 0 8px' }}>Account</h2>
          <p style={{ color: '#8888a8', fontSize: '0.88rem', margin: '0 0 20px' }}>Account ID: <code style={{ color: '#a89fff' }}>{user?.id?.slice(0, 8)}…</code></p>
          <p style={{ color: '#8888a8', fontSize: '0.88rem', margin: 0 }}>Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</p>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default SettingsPage;
