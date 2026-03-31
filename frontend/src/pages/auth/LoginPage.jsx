import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Zap } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const { login, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(form.email, form.password);
    if (result.success) {
      toast.success('Welcome back!');
      navigate('/dashboard');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-logo"><Zap size={22} /> PageBliss</div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Sign in to your account</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Email</label>
            <input
              type="email" required placeholder="you@example.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Password</label>
            <div className="input-wrap">
              <input
                type={showPw ? 'text' : 'password'} required placeholder="••••••••"
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              />
              <button type="button" className="eye-btn" onClick={() => setShowPw(v => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="auth-row">
            <span />
            <Link to="/auth/forgot-password" className="auth-link">Forgot password?</Link>
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/auth/register" className="auth-link">Create one free</Link>
        </p>
      </div>

      <style>{authStyles}</style>
    </div>
  );
}

const authStyles = `
  .auth-shell {
    min-height: 100vh; background: #0a0a0f;
    display: flex; align-items: center; justify-content: center; padding: 24px;
  }
  .auth-card {
    background: #12121a; border: 1px solid rgba(255,255,255,0.07);
    border-radius: 20px; padding: 48px 40px; width: 100%; max-width: 420px;
  }
  .auth-logo {
    display: flex; align-items: center; gap: 8px;
    font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.3rem;
    color: #6c63ff; margin-bottom: 32px;
  }
  .auth-title { font-family: 'Syne', sans-serif; font-size: 1.8rem; font-weight: 700; color: #f0f0f8; margin: 0 0 6px; }
  .auth-sub { color: #8888a8; font-size: 0.9rem; margin: 0 0 32px; }
  .auth-form { display: flex; flex-direction: column; gap: 18px; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { font-size: 0.85rem; color: #c0c0d8; font-weight: 500; }
  .field input, .input-wrap input {
    background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
    border-radius: 10px; padding: 12px 16px; color: #f0f0f8; font-size: 0.95rem;
    outline: none; width: 100%; font-family: inherit;
    transition: border-color 0.2s;
  }
  .field input:focus, .input-wrap input:focus { border-color: #6c63ff; }
  .input-wrap { position: relative; }
  .input-wrap input { padding-right: 44px; }
  .eye-btn {
    position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
    background: none; border: none; color: #8888a8; cursor: pointer; padding: 2px;
  }
  .auth-row { display: flex; justify-content: space-between; align-items: center; margin-top: -6px; }
  .auth-link { color: #6c63ff; font-size: 0.85rem; text-decoration: none; }
  .auth-link:hover { text-decoration: underline; }
  .btn-auth {
    background: linear-gradient(135deg, #6c63ff, #8b7fff);
    color: #fff; border: none; border-radius: 10px; padding: 14px;
    font-size: 1rem; font-weight: 600; cursor: pointer;
    font-family: inherit; transition: opacity 0.2s;
    margin-top: 4px;
  }
  .btn-auth:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-auth:hover:not(:disabled) { opacity: 0.9; }
  .auth-switch { color: #8888a8; font-size: 0.88rem; text-align: center; margin-top: 24px; }
`;
