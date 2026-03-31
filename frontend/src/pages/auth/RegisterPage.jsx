import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Zap } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ full_name: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const { register, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters');
    const result = await register(form.email, form.password, form.full_name);
    if (result.success) {
      toast.success('Account created! Check your email to confirm.');
      navigate('/auth/login');
    } else {
      toast.error(result.error);
    }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-logo"><Zap size={22} /> PageBliss</div>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-sub">Free forever. No credit card required.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Full Name</label>
            <input type="text" required placeholder="Adaeze Okonkwo" value={form.full_name} onChange={set('full_name')} />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" required placeholder="you@example.com" value={form.email} onChange={set('email')} />
          </div>
          <div className="field">
            <label>Password</label>
            <div className="input-wrap">
              <input
                type={showPw ? 'text' : 'password'} required placeholder="Min. 8 characters"
                value={form.password} onChange={set('password')}
              />
              <button type="button" className="eye-btn" onClick={() => setShowPw(v => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Creating account…' : 'Create free account'}
          </button>
        </form>

        <p className="auth-terms">
          By signing up you agree to our <a href="#" className="auth-link">Terms</a> and <a href="#" className="auth-link">Privacy Policy</a>.
        </p>

        <p className="auth-switch">
          Already have an account? <Link to="/auth/login" className="auth-link">Sign in</Link>
        </p>
      </div>

      <style>{`
        .auth-shell { min-height:100vh; background:#0a0a0f; display:flex; align-items:center; justify-content:center; padding:24px; }
        .auth-card { background:#12121a; border:1px solid rgba(255,255,255,0.07); border-radius:20px; padding:48px 40px; width:100%; max-width:420px; }
        .auth-logo { display:flex; align-items:center; gap:8px; font-family:'Syne',sans-serif; font-weight:800; font-size:1.3rem; color:#6c63ff; margin-bottom:32px; }
        .auth-title { font-family:'Syne',sans-serif; font-size:1.8rem; font-weight:700; color:#f0f0f8; margin:0 0 6px; }
        .auth-sub { color:#8888a8; font-size:0.9rem; margin:0 0 32px; }
        .auth-form { display:flex; flex-direction:column; gap:18px; }
        .field { display:flex; flex-direction:column; gap:6px; }
        .field label { font-size:0.85rem; color:#c0c0d8; font-weight:500; }
        .field input, .input-wrap input { background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:12px 16px; color:#f0f0f8; font-size:0.95rem; outline:none; width:100%; font-family:inherit; transition:border-color 0.2s; }
        .field input:focus, .input-wrap input:focus { border-color:#6c63ff; }
        .input-wrap { position:relative; }
        .input-wrap input { padding-right:44px; }
        .eye-btn { position:absolute; right:14px; top:50%; transform:translateY(-50%); background:none; border:none; color:#8888a8; cursor:pointer; }
        .btn-auth { background:linear-gradient(135deg,#6c63ff,#8b7fff); color:#fff; border:none; border-radius:10px; padding:14px; font-size:1rem; font-weight:600; cursor:pointer; font-family:inherit; transition:opacity 0.2s; margin-top:4px; }
        .btn-auth:disabled { opacity:0.6; cursor:not-allowed; }
        .auth-terms { color:#8888a8; font-size:0.8rem; text-align:center; margin-top:16px; }
        .auth-link { color:#6c63ff; font-size:0.85rem; text-decoration:none; }
        .auth-switch { color:#8888a8; font-size:0.88rem; text-align:center; margin-top:12px; }
      `}</style>
    </div>
  );
}
