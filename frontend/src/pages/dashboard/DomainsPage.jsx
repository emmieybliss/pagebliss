// ── DomainsPage.jsx ────────────────────────
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, Plus, CheckCircle, Clock, Trash2, ExternalLink } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function DomainsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ domain: '', page_id: '' });
  const [showAdd, setShowAdd] = useState(false);

  const { data: domains = [] } = useQuery({
    queryKey: ['domains'],
    queryFn: () => api.get('/domains').then(r => r.data)
  });

  const { data: pages = [] } = useQuery({
    queryKey: ['pages'],
    queryFn: () => api.get('/pages').then(r => r.data)
  });

  const addDomain = useMutation({
    mutationFn: (data) => api.post('/domains', data),
    onSuccess: () => { toast.success('Domain added! Follow DNS instructions.'); qc.invalidateQueries(['domains']); setShowAdd(false); setForm({ domain: '', page_id: '' }); },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to add domain')
  });

  const verifyDomain = useMutation({
    mutationFn: (id) => api.post(`/domains/${id}/verify`),
    onSuccess: (res) => { toast.success(res.data.verified ? 'Domain verified!' : res.data.message); qc.invalidateQueries(['domains']); },
    onError: (err) => toast.error(err.response?.data?.message || 'Verification failed')
  });

  const deleteDomain = useMutation({
    mutationFn: (id) => api.delete(`/domains/${id}`),
    onSuccess: () => { toast.success('Domain removed'); qc.invalidateQueries(['domains']); }
  });

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 900 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 6px' }}>Custom Domains</h1>
            <p style={{ color: '#8888a8', margin: 0 }}>Connect your own domain to a PageBliss page</p>
          </div>
          <button onClick={() => setShowAdd(true)} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px',
            background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none',
            borderRadius: 10, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600
          }}>
            <Plus size={15} /> Add Domain
          </button>
        </div>

        {/* Domain list */}
        {domains.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 80 }}>
            <Globe size={40} color="#8888a8" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, margin: '0 0 8px' }}>No custom domains yet</h3>
            <p style={{ color: '#8888a8' }}>Add a domain to replace your pagebliss.co subdomain.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {domains.map(d => (
              <div key={d.id} style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{d.domain}</span>
                      {d.verified
                        ? <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: '#43e97b' }}><CheckCircle size={12} /> Verified</span>
                        : <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: '#f5c842' }}><Clock size={12} /> Pending</span>
                      }
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#8888a8' }}>Page: {d.pages?.title || '—'}</div>
                    {!d.verified && (
                      <div style={{ marginTop: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '10px 14px', fontSize: '0.8rem' }}>
                        <div style={{ color: '#c0c0d8', marginBottom: 6, fontWeight: 500 }}>Add this DNS record:</div>
                        <div style={{ fontFamily: 'monospace', color: '#a89fff' }}>
                          CNAME {d.domain} → pages.pagebliss.co
                        </div>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {!d.verified && (
                      <button onClick={() => verifyDomain.mutate(d.id)} style={{
                        padding: '7px 14px', background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)',
                        borderRadius: 8, color: '#a89fff', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'inherit'
                      }}>Verify</button>
                    )}
                    <button onClick={() => deleteDomain.mutate(d.id)} style={{ background: 'rgba(255,101,132,0.08)', border: '1px solid rgba(255,101,132,0.2)', borderRadius: 8, padding: '7px', cursor: 'pointer', color: '#ff6584', display: 'flex' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add modal */}
        {showAdd && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
            <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: 40, width: '100%', maxWidth: 480 }}>
              <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, margin: '0 0 24px' }}>Add Custom Domain</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: '#c0c0d8', display: 'block', marginBottom: 6 }}>Domain</label>
                  <input value={form.domain} onChange={e => setForm(f => ({ ...f, domain: e.target.value }))} placeholder="yourdomain.com" style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '11px 14px', color: '#f0f0f8', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: '#c0c0d8', display: 'block', marginBottom: 6 }}>Attach to Page</label>
                  <select value={form.page_id} onChange={e => setForm(f => ({ ...f, page_id: e.target.value }))} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '11px 14px', color: '#f0f0f8', fontFamily: 'inherit', outline: 'none' }}>
                    <option value="">Select a page</option>
                    {pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAdd(false)} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#8888a8', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button onClick={() => addDomain.mutate(form)} disabled={!form.domain || !form.page_id} style={{ padding: '10px 24px', background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Add Domain</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
