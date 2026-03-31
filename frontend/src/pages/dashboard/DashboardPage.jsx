import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Globe, BarChart2, Trash2, Copy, ExternalLink, Zap, Eye, EyeOff, Loader2 } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import useAuthStore from '@/store/authStore';

export default function DashboardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showAiModal, setShowAiModal] = useState(false);

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ['pages'],
    queryFn: () => api.get('/pages').then(r => r.data)
  });

  const createPage = useMutation({
    mutationFn: (data) => api.post('/pages', data),
    onSuccess: (res) => {
      toast.success('Page created!');
      navigate(`/builder/${res.data.id}`);
    },
    onError: (err) => {
      const msg = err.response?.data?.error || 'Failed to create page';
      if (err.response?.data?.upgrade_required) {
        toast.error('Free plan allows 1 page. Upgrade to Pro!');
        navigate('/dashboard/billing');
      } else toast.error(msg);
    }
  });

  const deletePage = useMutation({
    mutationFn: (id) => api.delete(`/pages/${id}`),
    onSuccess: () => { toast.success('Page deleted'); qc.invalidateQueries(['pages']); }
  });

  const duplicatePage = useMutation({
    mutationFn: (id) => api.post(`/pages/${id}/duplicate`),
    onSuccess: (res) => { toast.success('Page duplicated'); qc.invalidateQueries(['pages']); navigate(`/builder/${res.data.id}`); },
    onError: (err) => {
      if (err.response?.data?.upgrade_required) { toast.error('Upgrade to Pro to duplicate pages'); navigate('/dashboard/billing'); }
    }
  });

  const generateWithAI = useMutation({
    mutationFn: async (prompt) => {
      const aiRes = await api.post('/ai/generate', { prompt });
      const pageData = aiRes.data.page;
      const pageRes = await api.post('/pages', { title: pageData.title, content: pageData });
      return pageRes.data;
    },
    onSuccess: (page) => { toast.success('AI page created!'); setShowAiModal(false); navigate(`/builder/${page.id}`); },
    onError: (err) => {
      const msg = err.response?.data?.error || 'AI generation failed';
      toast.error(msg);
    }
  });

  const publishToggle = useMutation({
    mutationFn: ({ id, published }) => api.post(`/pages/${id}/publish`, { publish: !published }),
    onSuccess: () => qc.invalidateQueries(['pages'])
  });

  const isPro = ['pro', 'business'].includes(user?.plan);

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 1100 }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 36 }}>
          <div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 6px' }}>
              My Pages
            </h1>
            <p style={{ color: '#8888a8', margin: 0, fontSize: '0.9rem' }}>
              {pages.length} page{pages.length !== 1 ? 's' : ''} · {user?.plan} plan
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setShowAiModal(true)} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px',
              background: 'rgba(108,99,255,0.12)', border: '1px solid rgba(108,99,255,0.3)',
              borderRadius: 10, color: '#a89fff', fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit'
            }}>
              <Zap size={15} /> AI Generate
            </button>
            <button onClick={() => createPage.mutate({ title: 'Untitled Page' })} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
              background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', border: 'none',
              borderRadius: 10, color: '#fff', fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600
            }}>
              <Plus size={16} /> New Page
            </button>
          </div>
        </div>

        {/* Free plan banner */}
        {!isPro && (
          <div style={{
            background: 'linear-gradient(135deg,rgba(108,99,255,0.1),rgba(255,101,132,0.08))',
            border: '1px solid rgba(108,99,255,0.2)', borderRadius: 12, padding: '16px 20px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28
          }}>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 3 }}>Free Plan — 1 page limit</div>
              <div style={{ fontSize: '0.82rem', color: '#8888a8' }}>Upgrade to Pro for unlimited pages, custom domains & AI generation.</div>
            </div>
            <button onClick={() => navigate('/dashboard/billing')} style={{
              background: 'linear-gradient(135deg,#6c63ff,#8b7fff)', color: '#fff', border: 'none',
              borderRadius: 8, padding: '8px 18px', fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, whiteSpace: 'nowrap'
            }}>
              Upgrade →
            </button>
          </div>
        )}

        {/* Pages grid */}
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
            <Loader2 size={32} color="#6c63ff" className="spin" />
          </div>
        ) : pages.length === 0 ? (
          <EmptyState onCreate={() => createPage.mutate({ title: 'Untitled Page' })} onAI={() => setShowAiModal(true)} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {pages.map(page => (
              <PageCard
                key={page.id} page={page}
                onEdit={() => navigate(`/builder/${page.id}`)}
                onDelete={() => { if (confirm('Delete this page?')) deletePage.mutate(page.id); }}
                onDuplicate={() => duplicatePage.mutate(page.id)}
                onAnalytics={() => navigate(`/dashboard/analytics/${page.id}`)}
                onTogglePublish={() => publishToggle.mutate({ id: page.id, published: page.published })}
              />
            ))}
          </div>
        )}
      </div>

      {/* AI Generate Modal */}
      {showAiModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24
        }}>
          <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: 40, width: '100%', maxWidth: 520 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Zap size={20} color="#6c63ff" />
              <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: '1.4rem', margin: 0 }}>AI Page Generator</h2>
            </div>
            <p style={{ color: '#8888a8', fontSize: '0.9rem', margin: '0 0 24px' }}>
              Describe your product or business and AI will build a full page in seconds.
            </p>
            <textarea
              value={aiPrompt}
              onChange={e => setAiPrompt(e.target.value)}
              placeholder="e.g. A fintech app that helps Nigerians send money abroad with low fees..."
              rows={4}
              style={{
                width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10, padding: '12px 16px', color: '#f0f0f8', fontSize: '0.95rem',
                outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box'
              }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 20, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowAiModal(false)} style={{
                padding: '10px 20px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10, color: '#8888a8', cursor: 'pointer', fontFamily: 'inherit'
              }}>Cancel</button>
              <button
                onClick={() => generateWithAI.mutate(aiPrompt)}
                disabled={!aiPrompt.trim() || generateWithAI.isPending}
                style={{
                  padding: '10px 24px', background: 'linear-gradient(135deg,#6c63ff,#8b7fff)',
                  border: 'none', borderRadius: 10, color: '#fff', cursor: 'pointer',
                  fontFamily: 'inherit', fontWeight: 600, opacity: (!aiPrompt.trim() || generateWithAI.isPending) ? 0.6 : 1
                }}>
                {generateWithAI.isPending ? 'Generating…' : '⚡ Generate Page'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </DashboardLayout>
  );
}

function PageCard({ page, onEdit, onDelete, onDuplicate, onAnalytics, onTogglePublish }) {
  return (
    <div style={{
      background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16,
      overflow: 'hidden', transition: 'border-color 0.2s', cursor: 'pointer'
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(108,99,255,0.3)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
    >
      {/* Thumbnail */}
      <div onClick={onEdit} style={{
        height: 140, background: 'linear-gradient(135deg,rgba(108,99,255,0.15),rgba(255,101,132,0.1))',
        display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: 8 }}>🖥</div>
          <div style={{ fontSize: '0.75rem', color: '#8888a8' }}>Click to edit</div>
        </div>
      </div>

      {/* Info */}
      <div style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
          <div>
            <h3 onClick={onEdit} style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer' }}>{page.title}</h3>
            <div style={{ fontSize: '0.75rem', color: '#8888a8' }}>
              {page.subdomain}.pagebliss.co
            </div>
          </div>
          <span style={{
            padding: '3px 10px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 600,
            background: page.published ? 'rgba(67,233,123,0.12)' : 'rgba(255,255,255,0.07)',
            color: page.published ? '#43e97b' : '#8888a8'
          }}>
            {page.published ? 'Live' : 'Draft'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8888a8', fontSize: '0.8rem', marginBottom: 14 }}>
          <BarChart2 size={13} /> {page.total_views?.toLocaleString() || 0} views
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={onEdit} style={btnStyle('#6c63ff', true)}>Edit</button>
          <button onClick={onTogglePublish} style={iconBtnStyle} title={page.published ? 'Unpublish' : 'Publish'}>
            {page.published ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          {page.published && (
            <button onClick={() => window.open(`https://${page.subdomain}.pagebliss.co`, '_blank')} style={iconBtnStyle} title="Open page">
              <ExternalLink size={14} />
            </button>
          )}
          <button onClick={onAnalytics} style={iconBtnStyle} title="Analytics"><BarChart2 size={14} /></button>
          <button onClick={onDuplicate} style={iconBtnStyle} title="Duplicate"><Copy size={14} /></button>
          <button onClick={onDelete} style={{ ...iconBtnStyle, marginLeft: 'auto' }} title="Delete">
            <Trash2 size={14} color="#ff6584" />
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onCreate, onAI }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 40px' }}>
      <div style={{ fontSize: '4rem', marginBottom: 20 }}>🚀</div>
      <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, margin: '0 0 10px' }}>Build your first page</h2>
      <p style={{ color: '#8888a8', margin: '0 0 32px' }}>Create a blank page or let AI design one for you.</p>
      <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
        <button onClick={onAI} style={btnStyle('#6c63ff', false, true)}>⚡ Generate with AI</button>
        <button onClick={onCreate} style={btnStyle('#6c63ff', true)}>+ Blank page</button>
      </div>
    </div>
  );
}

const btnStyle = (color, filled, large) => ({
  padding: large ? '12px 24px' : '8px 16px',
  background: filled ? `linear-gradient(135deg,${color},#8b7fff)` : 'transparent',
  border: `1px solid ${filled ? 'transparent' : 'rgba(255,255,255,0.1)'}`,
  borderRadius: 8, color: filled ? '#fff' : '#c0c0d8',
  fontSize: large ? '1rem' : '0.82rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: filled ? 600 : 400
});

const iconBtnStyle = {
  padding: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 7, color: '#8888a8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
};
