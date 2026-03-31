const express = require('express');
const router = express.Router();
const supabase = require('../db/client');

// ── Serve Published Page by Subdomain ─────
// This route is hit when someone visits {subdomain}.pagebliss.co
// The CDN/reverse proxy rewrites to /p/{subdomain}
router.get('/:subdomain', async (req, res, next) => {
  try {
    const { subdomain } = req.params;

    const { data: page, error } = await supabase
      .from('pages')
      .select('id, title, content, meta_title, meta_description, favicon_url, published, password_protected, page_password')
      .eq('subdomain', subdomain)
      .single();

    if (error || !page || !page.published) {
      return res.status(404).send(notFoundHTML());
    }

    // Minimal password check
    if (page.password_protected) {
      const suppliedPw = req.query.pw || req.headers['x-page-password'];
      if (suppliedPw !== page.page_password) {
        return res.send(passwordHTML(subdomain, req.query.error));
      }
    }

    // Return the page shell — frontend React app renders content from the JSON
    res.send(pageShellHTML(page));
  } catch (err) {
    next(err);
  }
});

// ── Get Page Content as JSON (for renderer) ─
// GET /p/:subdomain/content
router.get('/:subdomain/content', async (req, res, next) => {
  try {
    const { data: page } = await supabase
      .from('pages')
      .select('id, title, content, meta_title, meta_description, published, password_protected')
      .eq('subdomain', req.params.subdomain)
      .single();

    if (!page || !page.published) return res.status(404).json({ error: 'Not found' });

    res.json({
      id: page.id,
      title: page.meta_title || page.title,
      description: page.meta_description,
      content: page.content
    });
  } catch (err) {
    next(err);
  }
});

function pageShellHTML(page) {
  const title = page.meta_title || page.title;
  const description = page.meta_description || '';
  const favicon = page.favicon_url || '/favicon.ico';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(description)}" />
  <link rel="icon" href="${escHtml(favicon)}" />
  <meta property="og:title" content="${escHtml(title)}" />
  <meta property="og:description" content="${escHtml(description)}" />
  <meta name="robots" content="index, follow" />
  <script>
    window.__PAGE_ID__ = "${page.id}";
    window.__PAGEBLISS_API__ = "${process.env.FRONTEND_URL?.replace('localhost:5173', 'localhost:4000') || 'https://api.pagebliss.co'}";
  </script>
</head>
<body>
  <div id="pagebliss-root"></div>
  <script type="module" src="${process.env.FRONTEND_URL}/renderer.js"></script>
</body>
</html>`;
}

function notFoundHTML() {
  return `<!DOCTYPE html><html><head><title>Page Not Found</title></head>
<body style="font-family:sans-serif;text-align:center;padding:80px">
  <h1>404 — Page Not Found</h1>
  <p>This page doesn't exist or has been unpublished.</p>
  <a href="https://pagebliss.co">Create your own page with PageBliss →</a>
</body></html>`;
}

function passwordHTML(subdomain, error) {
  return `<!DOCTYPE html><html><head><title>Protected Page</title></head>
<body style="font-family:sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f5f5f5">
  <div style="background:#fff;padding:48px;border-radius:12px;max-width:400px;width:100%;box-shadow:0 4px 24px rgba(0,0,0,0.1)">
    <h2 style="margin:0 0 8px">🔒 Protected Page</h2>
    <p style="color:#666;margin:0 0 24px">Enter the password to view this page.</p>
    ${error ? '<p style="color:red;font-size:0.9rem">Incorrect password</p>' : ''}
    <form method="GET">
      <input type="password" name="pw" placeholder="Password" required
        style="width:100%;padding:12px;border:1px solid #ddd;border-radius:8px;font-size:1rem;margin-bottom:12px" />
      <button type="submit"
        style="width:100%;padding:12px;background:#6c63ff;color:#fff;border:none;border-radius:8px;font-size:1rem;cursor:pointer">
        Unlock
      </button>
    </form>
  </div>
</body></html>`;
}

const escHtml = str => String(str || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

module.exports = router;
