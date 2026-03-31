const express = require('express');
const router = express.Router();
const supabase = require('../db/client');
const { authenticate, requirePlan } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Helper: generate unique subdomain
const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const generateSubdomain = async (userId, title) => {
  const base = slugify(title) || 'my-page';
  let subdomain = base;
  let attempt = 0;

  while (true) {
    const candidate = attempt === 0 ? subdomain : `${subdomain}-${attempt}`;
    const { data } = await supabase.from('pages').select('id').eq('subdomain', candidate).single();
    if (!data) return candidate;
    attempt++;
  }
};

// ── List User Pages ───────────────────────
// GET /api/pages
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('pages')
      .select(`
        id, title, slug, published, subdomain, custom_domain,
        meta_title, created_at, updated_at, published_at,
        page_stats_daily (views, date)
      `)
      .eq('user_id', req.user.id)
      .order('updated_at', { ascending: false });

    if (error) throw error;

    // Aggregate total views per page
    const pages = data.map(page => ({
      ...page,
      total_views: (page.page_stats_daily || []).reduce((sum, d) => sum + d.views, 0),
      page_stats_daily: undefined
    }));

    res.json(pages);
  } catch (err) {
    next(err);
  }
});

// ── Create Page ───────────────────────────
// POST /api/pages
router.post('/', authenticate, async (req, res, next) => {
  try {
    // Free plan: max 1 page
    if (req.user.plan === 'free') {
      const { count } = await supabase
        .from('pages')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', req.user.id);

      if (count >= 1) {
        return res.status(403).json({
          error: 'Free plan allows 1 page. Upgrade to Pro for unlimited pages.',
          upgrade_required: true
        });
      }
    }

    const { title = 'Untitled Page', content = {} } = req.body;
    const slug = uuidv4().split('-')[0];
    const subdomain = await generateSubdomain(req.user.id, title);

    const { data, error } = await supabase
      .from('pages')
      .insert({
        user_id: req.user.id,
        title,
        slug,
        subdomain,
        content,
        published: false
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

// ── Get Single Page ───────────────────────
// GET /api/pages/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Page not found' });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ── Update Page (auto-save) ───────────────
// PATCH /api/pages/:id
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const allowed = ['title', 'content', 'meta_title', 'meta_description', 'favicon_url', 'password_protected', 'page_password'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const { data, error } = await supabase
      .from('pages')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Page not found' });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ── Publish / Unpublish ───────────────────
// POST /api/pages/:id/publish
router.post('/:id/publish', authenticate, async (req, res, next) => {
  try {
    const { publish = true } = req.body;

    const updates = {
      published: publish,
      ...(publish && { published_at: new Date().toISOString() })
    };

    const { data, error } = await supabase
      .from('pages')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Page not found' });

    res.json({
      ...data,
      public_url: publish
        ? `https://${data.subdomain}.${process.env.APP_DOMAIN}`
        : null
    });
  } catch (err) {
    next(err);
  }
});

// ── Duplicate Page ────────────────────────
// POST /api/pages/:id/duplicate
router.post('/:id/duplicate', authenticate, async (req, res, next) => {
  try {
    const { data: original, error } = await supabase
      .from('pages')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (error || !original) return res.status(404).json({ error: 'Page not found' });

    // Check free plan limit
    if (req.user.plan === 'free') {
      return res.status(403).json({ error: 'Upgrade to Pro to duplicate pages.', upgrade_required: true });
    }

    const newTitle = `${original.title} (Copy)`;
    const newSlug = uuidv4().split('-')[0];
    const newSubdomain = await generateSubdomain(req.user.id, newTitle);

    const { data: newPage, error: insertError } = await supabase
      .from('pages')
      .insert({
        user_id: req.user.id,
        title: newTitle,
        slug: newSlug,
        subdomain: newSubdomain,
        content: original.content,
        published: false,
        meta_title: original.meta_title,
        meta_description: original.meta_description
      })
      .select()
      .single();

    if (insertError) throw insertError;
    res.status(201).json(newPage);
  } catch (err) {
    next(err);
  }
});

// ── Delete Page ───────────────────────────
// DELETE /api/pages/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('pages')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.json({ message: 'Page deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
