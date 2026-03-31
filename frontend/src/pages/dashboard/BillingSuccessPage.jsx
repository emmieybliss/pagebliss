// BillingSuccessPage.jsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';

export function BillingSuccessPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { fetchMe } = useAuthStore();
  const ref = params.get('reference') || params.get('trxref');

  useEffect(() => {
    if (ref) {
      api.get(`/payments/verify/${ref}`).then(() => fetchMe()).catch(() => {});
    }
    const t = setTimeout(() => navigate('/dashboard/billing'), 5000);
    return () => clearTimeout(t);
  }, [ref]);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f0f0f8', fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ textAlign: 'center' }}>
        <CheckCircle size={64} color="#43e97b" style={{ margin: '0 auto 24px' }} />
        <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '2rem', fontWeight: 700, margin: '0 0 10px' }}>Payment Successful!</h1>
        <p style={{ color: '#8888a8', margin: '0 0 8px' }}>Your plan has been upgraded. Redirecting in 5 seconds…</p>
        <button onClick={() => navigate('/dashboard')} style={{ marginTop: 24, padding: '12px 28px', background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: '1rem' }}>
          Go to Dashboard →
        </button>
      </div>
    </div>
  );
}

export default BillingSuccessPage;
