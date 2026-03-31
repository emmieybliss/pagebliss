import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Trash2, Mail, Check } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function FormsPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['forms', pageId],
    queryFn: () => api.get(`/forms/${pageId}/submissions`).then(r => r.data)
  });

  const markRead = useMutation({
    mutationFn: (id) => api.patch(`/forms/submission/${id}/read`),
    onSuccess: () => qc.invalidateQueries(['forms', pageId])
  });

  const deleteSub = useMutation({
    mutationFn: (id) => api.delete(`/forms/submission/${id}`),
    onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries(['forms', pageId]); }
  });

  const handleExport = () => {
    window.open(`/api/forms/${pageId}/export`, '_blank');
  };

  const submissions = data?.submissions || [];

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 1100 }}>
        <button onClick={() => navigate('/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', color: '#8888a8', cursor: 'pointer', marginBottom: 28, fontFamily: 'inherit', fontSize: '0.9rem' }}>
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 4px' }}>Form Submissions</h1>
            <p style={{ color: '#8888a8', margin: 0 }}>{data?.page?.title} · {data?.total || 0} total</p>
          </div>
          {submissions.length > 0 && (
            <button onClick={handleExport} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px',
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 10, color: '#c0c0d8', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}>
              <Download size={15} /> Export CSV
            </button>
          )}
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#8888a8' }}>Loading…</div>
        ) : submissions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 80 }}>
            <Mail size={40} color="#8888a8" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, margin: '0 0 8px' }}>No submissions yet</h3>
            <p style={{ color: '#8888a8' }}>Form responses will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {submissions.map(sub => (
              <div key={sub.id} style={{
                background: sub.read ? '#12121a' : 'rgba(108,99,255,0.05)',
                border: `1px solid ${sub.read ? 'rgba(255,255,255,0.07)' : 'rgba(108,99,255,0.2)'}`,
                borderRadius: 14, padding: '20px 24px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    {!sub.read && (
                      <span style={{ display: 'inline-block', width: 8, height: 8, background: '#6c63ff', borderRadius: '50%', marginRight: 8 }} />
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                      {Object.entries(sub.data).map(([key, val]) => (
                        <div key={key}>
                          <div style={{ fontSize: '0.72rem', color: '#8888a8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 3 }}>{key}</div>
                          <div style={{ fontSize: '0.9rem', color: '#f0f0f8' }}>{val}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 12, fontSize: '0.78rem', color: '#8888a8' }}>
                      {new Date(sub.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginLeft: 16 }}>
                    {!sub.read && (
                      <button onClick={() => markRead.mutate(sub.id)} style={{ ...iconBtn, color: '#43e97b' }} title="Mark read">
                        <Check size={15} />
                      </button>
                    )}
                    <button onClick={() => deleteSub.mutate(sub.id)} style={{ ...iconBtn, color: '#ff6584' }} title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

const iconBtn = {
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 8, padding: '7px', cursor: 'pointer', display: 'flex', alignItems: 'center'
};
