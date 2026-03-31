const express = require('express');
const router = express.Router();
const supabase = require('../db/client');
const { authenticate } = require('../middleware/auth');

// ── Submit Form (public endpoint) ─────────
// POST /api/forms/submit
router.post('/submit', async (req, res, next) => {
  try {
    const { page_id, form_id, data: formData } = req.body;

    if (!page_id || !form_id || !formData) {
      return res.status(400).json({ error: 'page_id, form_id, and data are required' });
    }

    // Verify page is published
    const { data: page } = await supabase
      .from('pages')
      .select('id, user_id')
      .eq('id', page_id)
      .eq('published', true)
      .single();

    if (!page) return res.status(404).json({ error: 'Page not found' });

    // Basic spam check - max 10 fields, max 1000 chars per value
    if (Object.keys(formData).length > 10) {
      return res.status(400).json({ error: 'Too many fields' });
    }

    const sanitized = {};
    for (const [k, v] of Object.entries(formData)) {
      sanitized[k] = String(v).slice(0, 1000);
    }

    const ip = req.ip || req.connection.remoteAddress;
    const crypto = require('crypto');
    const ipHash = crypto.createHash('sha256').update(ip + process.env.JWT_SECRET).digest('hex').slice(0, 16);

    await supabase.from('form_submissions').insert({
      page_id,
      form_id,
      data: sanitized,
      ip_hash: ipHash
    });

    res.json({ success: true, message: 'Form submitted successfully' });
  } catch (err) {
    next(err);
  }
});

// ── Get Submissions for a Page ─────────────
// GET /api/forms/:pageId/submissions
router.get('/:pageId/submissions', authenticate, async (req, res, next) => {
  try {
    // Verify ownership
    const { data: page } = await supabase
      .from('pages')
      .select('id, title')
      .eq('id', req.params.pageId)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(404).json({ error: 'Page not found' });

    const page_size = Math.min(parseInt(req.query.limit) || 50, 100);
    const offset = parseInt(req.query.offset) || 0;

    const { data: submissions, count, error } = await supabase
      .from('form_submissions')
      .select('*', { count: 'exact' })
      .eq('page_id', req.params.pageId)
      .order('created_at', { ascending: false })
      .range(offset, offset + page_size - 1);

    if (error) throw error;

    res.json({
      page: { id: page.id, title: page.title },
      total: count,
      submissions: submissions || []
    });
  } catch (err) {
    next(err);
  }
});

// ── Mark Submission as Read ────────────────
// PATCH /api/forms/submission/:id/read
router.patch('/submission/:id/read', authenticate, async (req, res, next) => {
  try {
    // Verify the submission belongs to a page owned by the user
    const { data: sub } = await supabase
      .from('form_submissions')
      .select('id, page_id')
      .eq('id', req.params.id)
      .single();

    if (!sub) return res.status(404).json({ error: 'Submission not found' });

    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('id', sub.page_id)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(403).json({ error: 'Forbidden' });

    await supabase.from('form_submissions').update({ read: true }).eq('id', req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ── Export Submissions as CSV ──────────────
// GET /api/forms/:pageId/export
router.get('/:pageId/export', authenticate, async (req, res, next) => {
  try {
    const { data: page } = await supabase
      .from('pages')
      .select('id, title')
      .eq('id', req.params.pageId)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(404).json({ error: 'Page not found' });

    const { data: submissions } = await supabase
      .from('form_submissions')
      .select('data, created_at')
      .eq('page_id', req.params.pageId)
      .order('created_at', { ascending: false });

    if (!submissions?.length) return res.status(404).json({ error: 'No submissions found' });

    // Build CSV
    const allKeys = [...new Set(submissions.flatMap(s => Object.keys(s.data)))];
    const headers = ['submitted_at', ...allKeys];
    const rows = submissions.map(s => [
      s.created_at,
      ...allKeys.map(k => `"${(s.data[k] || '').replace(/"/g, '""')}"`)
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${page.title}-submissions.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// ── Delete Submission ──────────────────────
// DELETE /api/forms/submission/:id
router.delete('/submission/:id', authenticate, async (req, res, next) => {
  try {
    const { data: sub } = await supabase
      .from('form_submissions')
      .select('id, page_id')
      .eq('id', req.params.id)
      .single();

    if (!sub) return res.status(404).json({ error: 'Not found' });

    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('id', sub.page_id)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(403).json({ error: 'Forbidden' });

    await supabase.from('form_submissions').delete().eq('id', req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
