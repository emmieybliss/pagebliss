import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Check, X, Crown, Zap, Loader2 } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

const PLANS = [
  {
    key: 'free', label: 'Free', price: { monthly: 0, yearly: 0 }, color: '#8888a8',
    features: [
      { text: '1 published page', ok: true },
      { text: 'Drag-and-drop builder', ok: true },
      { text: 'PageBliss subdomain', ok: true },
      { text: 'Basic analytics', ok: true },
      { text: 'Custom domain', ok: false },
      { text: 'Remove watermark', ok: false },
      { text: 'AI generator (3/month)', ok: false },
      { text: 'Form exports', ok: false },
    ]
  },
  {
    key: 'pro', label: 'Pro', price: { monthly: 3500, yearly: 29400 }, color: '#6c63ff', popular: true,
    features: [
      { text: 'Unlimited pages', ok: true },
      { text: 'Custom domain', ok: true },
      { text: 'No watermark', ok: true },
      { text: 'AI generator (30/month)', ok: true },
      { text: 'Advanced analytics', ok: true },
      { text: 'Form exports (CSV)', ok: true },
      { text: 'White-label', ok: false },
      { text: 'Team seats', ok: false },
    ]
  },
  {
    key: 'business', label: 'Business', price: { monthly: 12000, yearly: 100800 }, color: '#f5c842',
    features: [
      { text: 'Everything in Pro', ok: true },
      { text: 'White-label branding', ok: true },
      { text: '5 team seats', ok: true },
      { text: 'AI generator (100/month)', ok: true },
      { text: 'Priority support', ok: true },
      { text: 'API access', ok: true },
      { text: 'Webhooks', ok: true },
      { text: 'Dedicated manager', ok: true },
    ]
  }
];

export default function BillingPage() {
  const user = useAuthStore(s => s.user);
  const [billing, setBilling] = useState('monthly');

  const { data: billingData, isLoading } = useQuery({
    queryKey: ['billing'],
    queryFn: () => api.get('/payments/billing').then(r => r.data)
  });

  const initPayment = useMutation({
    mutationFn: (plan_key) => api.post('/payments/initialize', { plan_key }).then(r => r.data),
    onSuccess: (data) => { window.location.href = data.authorization_url; },
    onError: () => toast.error('Failed to initialize payment')
  });

  const cancelSub = useMutation({
    mutationFn: () => api.post('/payments/cancel'),
    onSuccess: () => toast.success('Subscription cancelled. Active until billing period ends.'),
    onError: () => toast.error('Failed to cancel subscription')
  });

  const currentPlan = user?.plan || 'free';

  const handleUpgrade = (planKey) => {
    if (planKey === 'free') return;
    const key = `${planKey}_${billing}`;
    initPayment.mutate(key);
  };

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 1100 }}>
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 6px' }}>Billing</h1>
          <p style={{ color: '#8888a8', margin: 0 }}>Manage your plan and payment history</p>
        </div>

        {/* Current plan banner */}
        <div style={{
          background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16,
          padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Crown size={22} color="#f5c842" />
            <div>
              <div style={{ fontWeight: 600, textTransform: 'capitalize', marginBottom: 2 }}>{currentPlan} Plan</div>
              {billingData?.plan_expires_at && currentPlan !== 'free' ? (
                <div style={{ fontSize: '0.82rem', color: '#8888a8' }}>
                  Renews {new Date(billingData.plan_expires_at).toLocaleDateString()}
                </div>
              ) : (
                <div style={{ fontSize: '0.82rem', color: '#8888a8' }}>Free forever</div>
              )}
            </div>
          </div>
          {currentPlan !== 'free' && billingData?.subscription?.status === 'active' && (
            <button
              onClick={() => { if (confirm('Cancel subscription?')) cancelSub.mutate(); }}
              style={{ padding: '8px 16px', background: 'transparent', border: '1px solid rgba(255,101,132,0.3)', borderRadius: 8, color: '#ff6584', cursor: 'pointer', fontSize: '0.85rem', fontFamily: 'inherit' }}>
              {cancelSub.isPending ? 'Cancelling…' : 'Cancel Plan'}
            </button>
          )}
        </div>

        {/* Billing toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Choose a plan</h2>
          <div style={{ display: 'flex', background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 100, padding: 3 }}>
            {['monthly', 'yearly'].map(b => (
              <button key={b} onClick={() => setBilling(b)} style={{
                padding: '6px 18px', borderRadius: 100, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.85rem',
                background: billing === b ? '#6c63ff' : 'transparent',
                color: billing === b ? '#fff' : '#8888a8'
              }}>
                {b === 'yearly' ? 'Yearly (save 30%)' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        {/* Plans grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginBottom: 48 }}>
          {PLANS.map(plan => {
            const isCurrentPlan = currentPlan === plan.key;
            const price = billing === 'yearly' ? plan.price.yearly : plan.price.monthly;

            return (
              <div key={plan.key} style={{
                background: plan.popular ? 'linear-gradient(135deg,rgba(108,99,255,0.12),rgba(108,99,255,0.05))' : '#12121a',
                border: `1px solid ${plan.popular ? 'rgba(108,99,255,0.4)' : isCurrentPlan ? plan.color + '66' : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 16, padding: '32px 28px', position: 'relative'
              }}>
                {plan.popular && (
                  <div style={{
                    position: 'absolute', top: -12, right: 20,
                    background: 'linear-gradient(90deg,#6c63ff,#ff6584)', color: '#fff',
                    fontSize: '0.72rem', padding: '4px 14px', borderRadius: 100, fontWeight: 600
                  }}>Most Popular</div>
                )}

                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '0.8rem', fontWeight: 600, color: plan.color, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>{plan.label}</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '2.8rem', fontWeight: 800, marginBottom: 4 }}>
                  {price === 0 ? 'Free' : `₦${price.toLocaleString()}`}
                </div>
                {price > 0 && <div style={{ color: '#8888a8', fontSize: '0.82rem', marginBottom: 24 }}>per {billing === 'yearly' ? 'year' : 'month'}</div>}
                {price === 0 && <div style={{ color: '#8888a8', fontSize: '0.82rem', marginBottom: 24 }}>forever</div>}

                <ul style={{ listStyle: 'none', margin: '0 0 28px', padding: 0 }}>
                  {plan.features.map((f, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '0.88rem', color: f.ok ? '#c0c0d8' : '#555577' }}>
                      {f.ok ? <Check size={14} color="#43e97b" /> : <X size={14} color="#444466" />}
                      {f.text}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => !isCurrentPlan && handleUpgrade(plan.key)}
                  disabled={isCurrentPlan || initPayment.isPending}
                  style={{
                    width: '100%', padding: '13px', borderRadius: 10, border: 'none',
                    background: isCurrentPlan ? 'rgba(255,255,255,0.06)' : plan.popular ? 'linear-gradient(135deg,#6c63ff,#8b7fff)' : 'rgba(255,255,255,0.08)',
                    color: isCurrentPlan ? '#8888a8' : '#fff',
                    fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600,
                    cursor: isCurrentPlan ? 'default' : 'pointer',
                    transition: 'opacity 0.2s'
                  }}>
                  {isCurrentPlan ? 'Current plan' : plan.key === 'free' ? 'Downgrade' : initPayment.isPending ? 'Loading…' : `Upgrade to ${plan.label}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Payment history */}
        {billingData?.payment_history?.length > 0 && (
          <div>
            <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.2rem', fontWeight: 700, marginBottom: 20 }}>Payment History</h2>
            <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                    {['Event', 'Amount', 'Date'].map(h => (
                      <th key={h} style={{ padding: '12px 20px', textAlign: 'left', fontSize: '0.78rem', color: '#8888a8', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {billingData.payment_history.map((e, i) => (
                    <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '14px 20px', fontSize: '0.88rem', textTransform: 'capitalize' }}>{e.event_type.replace('.', ' ')}</td>
                      <td style={{ padding: '14px 20px', fontSize: '0.88rem' }}>
                        {e.amount ? `₦${(e.amount / 100).toLocaleString()}` : '—'}
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '0.88rem', color: '#8888a8' }}>
                        {new Date(e.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
