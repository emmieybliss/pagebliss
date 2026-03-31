-- ============================================
-- PageBliss Database Schema
-- PostgreSQL / Supabase
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── USERS ──────────────────────────────────
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         TEXT UNIQUE NOT NULL,
  full_name     TEXT,
  avatar_url    TEXT,
  plan          TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','business')),
  plan_expires_at TIMESTAMPTZ,
  paystack_customer_code TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── PAGES ──────────────────────────────────
CREATE TABLE pages (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT 'Untitled Page',
  slug          TEXT NOT NULL,
  content       JSONB NOT NULL DEFAULT '{}',     -- Craft.js serialized JSON
  published     BOOLEAN DEFAULT FALSE,
  custom_domain TEXT,
  subdomain     TEXT UNIQUE,                      -- username.pagebliss.co
  meta_title    TEXT,
  meta_description TEXT,
  favicon_url   TEXT,
  password_protected BOOLEAN DEFAULT FALSE,
  page_password TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  published_at  TIMESTAMPTZ,
  UNIQUE(user_id, slug)
);

-- ── ANALYTICS ──────────────────────────────
CREATE TABLE page_views (
  id            BIGSERIAL PRIMARY KEY,
  page_id       UUID NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  visitor_id    TEXT,                             -- anonymous fingerprint
  ip_hash       TEXT,                             -- hashed for privacy
  country       TEXT,
  city          TEXT,
  device        TEXT CHECK (device IN ('desktop','mobile','tablet')),
  browser       TEXT,
  referrer      TEXT,
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  session_duration_s INTEGER,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Daily aggregated stats (for fast dashboard queries)
CREATE TABLE page_stats_daily (
  id            BIGSERIAL PRIMARY KEY,
  page_id       UUID NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  date          DATE NOT NULL,
  views         INTEGER DEFAULT 0,
  unique_visitors INTEGER DEFAULT 0,
  avg_duration_s  INTEGER DEFAULT 0,
  UNIQUE(page_id, date)
);

-- ── FORM SUBMISSIONS ───────────────────────
CREATE TABLE form_submissions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  page_id       UUID NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  form_id       TEXT NOT NULL,                   -- matches element ID in builder
  data          JSONB NOT NULL,                  -- { "email": "...", "name": "..." }
  ip_hash       TEXT,
  read          BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── CUSTOM DOMAINS ─────────────────────────
CREATE TABLE custom_domains (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  page_id       UUID NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain        TEXT UNIQUE NOT NULL,
  verified      BOOLEAN DEFAULT FALSE,
  verification_token TEXT NOT NULL DEFAULT uuid_generate_v4()::TEXT,
  ssl_status    TEXT DEFAULT 'pending' CHECK (ssl_status IN ('pending','active','error')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  verified_at   TIMESTAMPTZ
);

-- ── SUBSCRIPTIONS / PAYMENTS ───────────────
CREATE TABLE subscriptions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  paystack_subscription_code TEXT UNIQUE,
  paystack_plan_code TEXT,
  plan          TEXT NOT NULL CHECK (plan IN ('pro','business')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled','expired')),
  amount        INTEGER NOT NULL,                -- in kobo
  currency      TEXT DEFAULT 'NGN',
  billing_cycle TEXT DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly','yearly')),
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  cancelled_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE payment_events (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id),
  event_type    TEXT NOT NULL,                   -- paystack event name
  reference     TEXT,
  amount        INTEGER,
  currency      TEXT DEFAULT 'NGN',
  metadata      JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── AI GENERATIONS ─────────────────────────
CREATE TABLE ai_generations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt        TEXT NOT NULL,
  result        JSONB,
  tokens_used   INTEGER,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Monthly AI usage tracking (free plan = 3/mo, pro = 30/mo)
CREATE TABLE ai_usage (
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month         TEXT NOT NULL,                   -- '2026-03'
  count         INTEGER DEFAULT 0,
  PRIMARY KEY (user_id, month)
);

-- ── INDEXES ────────────────────────────────
CREATE INDEX idx_pages_user_id ON pages(user_id);
CREATE INDEX idx_pages_subdomain ON pages(subdomain);
CREATE INDEX idx_pages_custom_domain ON custom_domains(domain);
CREATE INDEX idx_page_views_page_id ON page_views(page_id);
CREATE INDEX idx_page_views_created_at ON page_views(created_at);
CREATE INDEX idx_form_submissions_page_id ON form_submissions(page_id);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);

-- ── ROW LEVEL SECURITY (Supabase) ──────────
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE form_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;

-- Users can only read/edit their own data
CREATE POLICY "users_own_data" ON users FOR ALL USING (auth.uid() = id);
CREATE POLICY "pages_own_data" ON pages FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "forms_own_data" ON form_submissions FOR ALL USING (
  auth.uid() = (SELECT user_id FROM pages WHERE id = page_id)
);
CREATE POLICY "domains_own_data" ON custom_domains FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "subscriptions_own_data" ON subscriptions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "ai_own_data" ON ai_generations FOR ALL USING (auth.uid() = user_id);

-- ── FUNCTIONS ──────────────────────────────
-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_pages_updated_at BEFORE UPDATE ON pages FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Upsert daily stats (called from backend after each page view)
CREATE OR REPLACE FUNCTION increment_page_stats(p_page_id UUID, p_date DATE)
RETURNS VOID AS $$
BEGIN
  INSERT INTO page_stats_daily (page_id, date, views, unique_visitors)
  VALUES (p_page_id, p_date, 1, 1)
  ON CONFLICT (page_id, date)
  DO UPDATE SET views = page_stats_daily.views + 1;
END;
$$ LANGUAGE plpgsql;
