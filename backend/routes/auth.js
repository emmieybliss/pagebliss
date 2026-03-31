const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');
const supabase = require('../db/client');
const { authenticate } = require('../middleware/auth');

const authClient = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// ── Register ──────────────────────────────
// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Email, password and full name are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Create Supabase auth user
    const { data: authData, error: authError } = await authClient.auth.admin.createUser({
      email,
      password,
      email_confirm: false
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        return res.status(409).json({ error: 'Email already in use' });
      }
      throw authError;
    }

    // Create user profile
    const { error: profileError } = await supabase.from('users').insert({
      id: authData.user.id,
      email,
      full_name,
      plan: 'free'
    });

    if (profileError) throw profileError;

    // Send confirmation email via Supabase
    await authClient.auth.admin.generateLink({
      type: 'signup',
      email,
      options: { redirect_to: `${process.env.FRONTEND_URL}/auth/confirm` }
    });

    res.status(201).json({ message: 'Account created. Please check your email to confirm.' });
  } catch (err) {
    next(err);
  }
});

// ── Login ─────────────────────────────────
// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const { data, error } = await authClient.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: 'Invalid email or password' });

    // Fetch profile
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: { ...data.user, ...profile }
    });
  } catch (err) {
    next(err);
  }
});

// ── Refresh Token ─────────────────────────
// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) return res.status(400).json({ error: 'Refresh token required' });

    const { data, error } = await authClient.auth.refreshSession({ refresh_token });
    if (error) return res.status(401).json({ error: 'Invalid refresh token' });

    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
  } catch (err) {
    next(err);
  }
});

// ── Get Profile ───────────────────────────
// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const { data: profile } = await supabase
    .from('users')
    .select('id, email, full_name, avatar_url, plan, plan_expires_at, created_at')
    .eq('id', req.user.id)
    .single();

  // Page count
  const { count: pageCount } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.user.id);

  res.json({ ...profile, page_count: pageCount });
});

// ── Update Profile ────────────────────────
// PATCH /api/auth/me
router.patch('/me', authenticate, async (req, res, next) => {
  try {
    const { full_name, avatar_url } = req.body;
    const updates = {};
    if (full_name) updates.full_name = full_name;
    if (avatar_url) updates.avatar_url = avatar_url;

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ── Forgot Password ───────────────────────
// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    await authClient.auth.resetPasswordForEmail(email, {
      redirect_to: `${process.env.FRONTEND_URL}/auth/reset-password`
    });

    // Always return success to prevent email enumeration
    res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
});

// ── Logout ────────────────────────────────
// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
