const express = require('express');
const router = express.Router();
const supabase = require('../db/client');
const { authenticate } = require('../middleware/auth');
const UAParser = require('ua-parser-js');
const geoip = require('geoip-lite');
const crypto = require('crypto');

// ── Track Page View (public) ──────────────
// POST /api/analytics/track
router.post('/track', async (req, res, next) => {
  try {
    const { page_id, referrer, utm_source, utm_medium, utm_campaign, session_duration_s } = req.body;
    if (!page_id) return res.status(400).json({ error: 'page_id required' });

    // Verify page is published
    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('id', page_id)
      .eq('published', true)
      .single();
    if (!page) return res.status(404).json({ error: 'Page not found' });

    // Parse UA
    const ua = new UAParser(req.headers['user-agent']);
    const deviceType = ua.getDevice().type || 'desktop';
    const browser = ua.getBrowser().name;

    // GeoIP
    const ip = req.ip || req.connection.remoteAddress;
    const geo = geoip.lookup(ip) || {};

    // Hash IP for privacy (no PII stored)
    const ipHash = crypto.createHash('sha256').update(ip + process.env.JWT_SECRET).digest('hex').slice(0, 16);
    const visitorId = crypto.createHash('sha256').update(ip + req.headers['user-agent']).digest('hex').slice(0, 16);

    await supabase.from('page_views').insert({
      page_id,
      visitor_id: visitorId,
      ip_hash: ipHash,
      country: geo.country,
      city: geo.city,
      device: ['desktop', 'mobile', 'tablet'].includes(deviceType) ? deviceType : 'desktop',
      browser,
      referrer: referrer?.slice(0, 500),
      utm_source,
      utm_medium,
      utm_campaign,
      session_duration_s
    });

    // Increment daily stats
    await supabase.rpc('increment_page_stats', {
      p_page_id: page_id,
      p_date: new Date().toISOString().split('T')[0]
    });

    res.json({ tracked: true });
  } catch (err) {
    next(err);
  }
});

// ── Get Page Analytics (owner only) ──────
// GET /api/analytics/:pageId?range=7d|30d|90d
router.get('/:pageId', authenticate, async (req, res, next) => {
  try {
    // Verify ownership
    const { data: page } = await supabase
      .from('pages')
      .select('id, title')
      .eq('id', req.params.pageId)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(404).json({ error: 'Page not found' });

    const range = req.query.range || '30d';
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    // Daily stats
    const { data: dailyStats } = await supabase
      .from('page_stats_daily')
      .select('date, views, unique_visitors')
      .eq('page_id', req.params.pageId)
      .gte('date', since.toISOString().split('T')[0])
      .order('date', { ascending: true });

    // Raw views for breakdowns
    const { data: views } = await supabase
      .from('page_views')
      .select('country, device, browser, referrer, utm_source, created_at')
      .eq('page_id', req.params.pageId)
      .gte('created_at', since.toISOString());

    // Compute breakdowns
    const countBy = (arr, key) => {
      const counts = {};
      arr.forEach(v => { const k = v[key] || 'Unknown'; counts[k] = (counts[k] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));
    };

    const totalViews = dailyStats?.reduce((s, d) => s + d.views, 0) || 0;
    const totalVisitors = dailyStats?.reduce((s, d) => s + d.unique_visitors, 0) || 0;

    res.json({
      page: { id: page.id, title: page.title },
      summary: {
        total_views: totalViews,
        total_visitors: totalVisitors,
        avg_daily_views: days > 0 ? Math.round(totalViews / days) : 0
      },
      daily: dailyStats || [],
      breakdowns: {
        countries: countBy(views || [], 'country'),
        devices: countBy(views || [], 'device'),
        browsers: countBy(views || [], 'browser'),
        referrers: countBy(views || [], 'referrer'),
        utm_sources: countBy(views || [], 'utm_source')
      }
    });
  } catch (err) {
    next(err);
  }
});

// ── Dashboard Overview ────────────────────
// GET /api/analytics/overview
router.get('/overview/summary', authenticate, async (req, res, next) => {
  try {
    const since = new Date();
    since.setDate(since.getDate() - 30);

    // Get all user page IDs
    const { data: pages } = await supabase
      .from('pages')
      .select('id, title, subdomain, published')
      .eq('user_id', req.user.id);

    const pageIds = pages?.map(p => p.id) || [];
    if (pageIds.length === 0) return res.json({ total_views: 0, pages: [] });

    const { data: stats } = await supabase
      .from('page_stats_daily')
      .select('page_id, views, unique_visitors, date')
      .in('page_id', pageIds)
      .gte('date', since.toISOString().split('T')[0]);

    const pageStats = {};
    (stats || []).forEach(s => {
      if (!pageStats[s.page_id]) pageStats[s.page_id] = { views: 0, visitors: 0 };
      pageStats[s.page_id].views += s.views;
      pageStats[s.page_id].visitors += s.unique_visitors;
    });

    const result = pages.map(p => ({
      ...p,
      views_30d: pageStats[p.id]?.views || 0,
      visitors_30d: pageStats[p.id]?.visitors || 0
    })).sort((a, b) => b.views_30d - a.views_30d);

    res.json({
      total_views_30d: result.reduce((s, p) => s + p.views_30d, 0),
      total_visitors_30d: result.reduce((s, p) => s + p.visitors_30d, 0),
      pages: result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
