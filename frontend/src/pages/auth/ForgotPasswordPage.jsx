import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (_) {
      toast.error('Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: '48px 40px', width: '100%', maxWidth: 420 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: '1.3rem', color: '#6c63ff', marginBottom: 32 }}>
          <Zap size={22} /> PageBliss
        </div>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>📧</div>
            <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: '#f0f0f8', margin: '0 0 10px' }}>Check your email</h2>
            <p style={{ color: '#8888a8', margin: '0 0 28px' }}>If that email exists, a reset link has been sent.</p>
            <Link to="/auth/login" style={{ color: '#6c63ff', textDecoration: 'none', fontSize: '0.9rem' }}>← Back to login</Link>
          </div>
        ) : (
          <>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, color: '#f0f0f8', margin: '0 0 8px' }}>Reset password</h1>
            <p style={{ color: '#8888a8', margin: '0 0 28px', fontSize: '0.9rem' }}>We'll send you a reset link.</p>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: '#c0c0d8', display: 'block', marginBottom: 6 }}>Email</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '12px 14px', color: '#f0f0f8', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <button type="submit" disabled={loading} style={{ padding: '13px', background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none', borderRadius: 10, color: '#fff', fontSize: '1rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                {loading ? 'Sending…' : 'Send Reset Link'}
              </button>
            </form>
            <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.88rem' }}>
              <Link to="/auth/login" style={{ color: '#6c63ff', textDecoration: 'none' }}>← Back to login</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
