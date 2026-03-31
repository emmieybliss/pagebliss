const express = require('express');
const router = express.Router();
const dns = require('dns').promises;
const supabase = require('../db/client');
const { authenticate, requirePlan } = require('../middleware/auth');

// ── Add Custom Domain ─────────────────────
// POST /api/domains
router.post('/', authenticate, requirePlan('pro'), async (req, res, next) => {
  try {
    const { domain, page_id } = req.body;
    if (!domain || !page_id) return res.status(400).json({ error: 'domain and page_id are required' });

    // Validate domain format
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    if (!domainRegex.test(domain)) return res.status(400).json({ error: 'Invalid domain format' });

    // Verify page ownership
    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('id', page_id)
      .eq('user_id', req.user.id)
      .single();

    if (!page) return res.status(404).json({ error: 'Page not found' });

    // Check if domain is already in use
    const { data: existing } = await supabase
      .from('custom_domains')
      .select('id')
      .eq('domain', domain)
      .single();

    if (existing) return res.status(409).json({ error: 'Domain already registered' });

    const { data, error } = await supabase
      .from('custom_domains')
      .insert({
        page_id,
        user_id: req.user.id,
        domain: domain.toLowerCase(),
        verified: false
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      ...data,
      dns_instructions: {
        type: 'CNAME',
        name: domain,
        value: `pages.${process.env.APP_DOMAIN}`,
        note: `Add a CNAME record pointing ${domain} to pages.${process.env.APP_DOMAIN}`,
        verification_token: data.verification_token,
        txt_record: {
          type: 'TXT',
          name: `_pagebliss.${domain}`,
          value: data.verification_token
        }
      }
    });
  } catch (err) {
    next(err);
  }
});

// ── Verify Domain DNS ─────────────────────
// POST /api/domains/:id/verify
router.post('/:id/verify', authenticate, requirePlan('pro'), async (req, res, next) => {
  try {
    const { data: record } = await supabase
      .from('custom_domains')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (!record) return res.status(404).json({ error: 'Domain record not found' });

    let verified = false;
    let verificationMethod = null;

    // Method 1: Check TXT record
    try {
      const txtRecords = await dns.resolveTxt(`_pagebliss.${record.domain}`);
      const flat = txtRecords.flat();
      if (flat.includes(record.verification_token)) {
        verified = true;
        verificationMethod = 'TXT';
      }
    } catch (_) {}

    // Method 2: Check CNAME
    if (!verified) {
      try {
        const cnameRecords = await dns.resolveCname(record.domain);
        if (cnameRecords.some(r => r.includes(process.env.APP_DOMAIN))) {
          verified = true;
          verificationMethod = 'CNAME';
        }
      } catch (_) {}
    }

    if (!verified) {
      return res.status(400).json({
        verified: false,
        message: 'DNS record not found yet. DNS propagation can take up to 48 hours.',
        instructions: {
          txt: { name: `_pagebliss.${record.domain}`, value: record.verification_token },
          cname: { name: record.domain, value: `pages.${process.env.APP_DOMAIN}` }
        }
      });
    }

    // Update verified
    const { data: updated } = await supabase
      .from('custom_domains')
      .update({ verified: true, verified_at: new Date().toISOString(), ssl_status: 'active' })
      .eq('id', record.id)
      .select()
      .single();

    // Link domain to page
    await supabase
      .from('pages')
      .update({ custom_domain: record.domain })
      .eq('id', record.page_id);

    res.json({ verified: true, method: verificationMethod, domain: updated });
  } catch (err) {
    next(err);
  }
});

// ── List Domains ──────────────────────────
// GET /api/domains
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('custom_domains')
      .select('*, pages(title, published)')
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ── Delete Domain ─────────────────────────
// DELETE /api/domains/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { data: record } = await supabase
      .from('custom_domains')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (!record) return res.status(404).json({ error: 'Not found' });

    await supabase.from('custom_domains').delete().eq('id', record.id);
    await supabase.from('pages').update({ custom_domain: null }).eq('id', record.page_id);

    res.json({ message: 'Domain removed' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
