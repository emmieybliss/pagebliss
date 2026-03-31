import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, Users, TrendingUp, Globe, Monitor, Smartphone } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import api from '@/lib/api';

export default function AnalyticsPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [range, setRange] = useState('30d');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', pageId, range],
    queryFn: () => api.get(`/analytics/${pageId}?range=${range}`).then(r => r.data)
  });

  const chartData = (data?.daily || []).map(d => ({
    date: new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    views: d.views,
    visitors: d.unique_visitors
  }));

  return (
    <DashboardLayout>
      <div style={{ padding: '40px 48px', color: '#f0f0f8', maxWidth: 1100 }}>
        <button onClick={() => navigate('/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', color: '#8888a8', cursor: 'pointer', marginBottom: 28, fontFamily: 'inherit', fontSize: '0.9rem' }}>
          <ArrowLeft size={16} /> Back to Pages
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: '1.8rem', fontWeight: 700, margin: '0 0 4px' }}>
              {data?.page?.title || 'Analytics'}
            </h1>
            <p style={{ color: '#8888a8', margin: 0, fontSize: '0.9rem' }}>Page performance overview</p>
          </div>
          <div style={{ display: 'flex', background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: 3 }}>
            {['7d', '30d', '90d'].map(r => (
              <button key={r} onClick={() => setRange(r)} style={{
                padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.82rem',
                background: range === r ? '#6c63ff' : 'transparent',
                color: range === r ? '#fff' : '#8888a8'
              }}>{r}</button>
            ))}
          </div>
        </div>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginBottom: 32 }}>
          {[
            { label: 'Total Views', value: data?.summary?.total_views?.toLocaleString() || '0', icon: Eye, color: '#6c63ff' },
            { label: 'Unique Visitors', value: data?.summary?.total_visitors?.toLocaleString() || '0', icon: Users, color: '#43e97b' },
            { label: 'Avg Daily Views', value: data?.summary?.avg_daily_views?.toLocaleString() || '0', icon: TrendingUp, color: '#f5c842' }
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '24px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ color: '#8888a8', fontSize: '0.82rem', marginBottom: 8 }}>{label}</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontSize: '2rem', fontWeight: 700 }}>{value}</div>
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color={color} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '28px', marginBottom: 24 }}>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, margin: '0 0 24px', fontSize: '1rem' }}>Views over time</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: '#8888a8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8888a8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a1a26', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f0f0f8' }} />
                <Line type="monotone" dataKey="views" stroke="#6c63ff" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="visitors" stroke="#43e97b" strokeWidth={2} dot={false} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8888a8' }}>No data yet for this period</div>
          )}
        </div>

        {/* Breakdowns */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Countries */}
          <BreakdownCard title="Top Countries" icon={Globe} data={data?.breakdowns?.countries} />
          {/* Devices */}
          <BreakdownCard title="Devices" icon={Monitor} data={data?.breakdowns?.devices} />
        </div>
      </div>
    </DashboardLayout>
  );
}

function BreakdownCard({ title, icon: Icon, data = [] }) {
  const max = data[0]?.count || 1;
  return (
    <div style={{ background: '#12121a', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <Icon size={16} color="#8888a8" />
        <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, margin: 0, fontSize: '0.95rem' }}>{title}</h3>
      </div>
      {data.length === 0 ? (
        <p style={{ color: '#8888a8', fontSize: '0.85rem', margin: 0 }}>No data yet</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.slice(0, 5).map(item => (
            <div key={item.name}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.85rem' }}>
                <span>{item.name}</span><span style={{ color: '#8888a8' }}>{item.count}</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 4 }}>
                <div style={{ height: '100%', background: '#6c63ff', borderRadius: 4, width: `${(item.count / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
