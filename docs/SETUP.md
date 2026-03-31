# PageBliss — Complete Setup & Deployment Guide

## Project Structure
```
pagebliss/
├── frontend/          # React + Vite + Craft.js  → deploy to Vercel
├── backend/           # Node.js + Express API     → deploy to Railway
└── database/          # PostgreSQL schema         → hosted on Supabase
```

---

## 1. Database Setup (Supabase)

1. Create a project at https://supabase.com
2. Go to **SQL Editor** and run `database/schema.sql`
3. Note your project URL and service role key

---

## 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Fill in all values in .env
npm install
npm run dev   # runs on http://localhost:4000
```

### Paystack Plan Setup
1. Login to https://dashboard.paystack.com
2. Go to **Products → Plans**
3. Create 4 plans:
   - Pro Monthly: ₦3,500/month
   - Pro Yearly: ₦29,400/year
   - Business Monthly: ₦12,000/month
   - Business Yearly: ₦100,800/year
4. Copy each plan code into your `.env` file

### Paystack Webhook
1. Go to **Settings → API Keys & Webhooks**
2. Set webhook URL: `https://your-api.railway.app/api/payments/webhook`
3. Copy the secret key to `PAYSTACK_WEBHOOK_SECRET`

---

## 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:4000/api for local dev
npm install
npm run dev   # runs on http://localhost:5173
```

Create `frontend/.env`:
```
VITE_API_URL=http://localhost:4000/api
```

---

## 4. Deployment

### Backend → Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

cd backend
railway login
railway init
railway up

# Set environment variables in Railway dashboard
# Copy all values from .env
```

### Frontend → Vercel
```bash
cd frontend
npx vercel

# Set environment variable in Vercel dashboard:
# VITE_API_URL = https://your-app.railway.app/api
```

### Custom Subdomain Routing
For `{subdomain}.pagebliss.co` to work:

1. Add a **wildcard DNS record** in Cloudflare:
   ```
   Type: CNAME
   Name: *
   Target: your-vercel-app.vercel.app
   ```

2. Add wildcard domain in Vercel:
   - Go to Project → Settings → Domains
   - Add `*.pagebliss.co`

3. The `/p/:subdomain` backend route handles page serving

---

## 5. Environment Variables Reference

### Backend `.env`
| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (keep secret!) |
| `PAYSTACK_SECRET_KEY` | Paystack secret key |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook secret |
| `ANTHROPIC_API_KEY` | Claude API key for AI generation |
| `APP_DOMAIN` | Your domain e.g. `pagebliss.co` |
| `FRONTEND_URL` | e.g. `https://app.pagebliss.co` |

### Frontend `.env`
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API URL |

---

## 6. Free Plan Enforcement Logic

| Feature | Free | Pro | Business |
|---|---|---|---|
| Pages | 1 | Unlimited | Unlimited |
| Custom domain | ✗ | ✓ | ✓ |
| Watermark | Always | Removable | Removable |
| AI generator | 3/mo | 30/mo | 100/mo |
| Form export | ✗ | ✓ CSV | ✓ CSV |
| API access | ✗ | ✗ | ✓ |
| Team seats | 1 | 1 | 5 |

Enforcement is in:
- `backend/routes/pages.js` (page count check)
- `backend/middleware/auth.js` (`requirePlan` middleware)
- `backend/routes/ai.js` (AI usage limits)
- `backend/routes/domains.js` (pro plan required)

---

## 7. Cron Job for Expired Plans

Add this to your backend (node-cron):

```js
const cron = require('node-cron');

// Run daily at midnight
cron.schedule('0 0 * * *', async () => {
  const { data: expired } = await supabase
    .from('users')
    .select('id')
    .lt('plan_expires_at', new Date().toISOString())
    .neq('plan', 'free');

  for (const user of (expired || [])) {
    await supabase.from('users').update({ plan: 'free', plan_expires_at: null }).eq('id', user.id);
    console.log(`Downgraded expired user: ${user.id}`);
  }
});
```

---

## 8. Architecture Diagram

```
Browser
  │
  ├── app.pagebliss.co     → Vercel (React frontend)
  │     └── /builder       → Craft.js editor
  │     └── /dashboard     → Pages, Analytics, Billing
  │
  ├── *.pagebliss.co       → Vercel (page renderer)
  │     └── /p/:subdomain  → Rendered published pages
  │
  └── api.pagebliss.co     → Railway (Express API)
        ├── /auth          → Supabase Auth
        ├── /pages         → CRUD + publish
        ├── /analytics     → Track + query views
        ├── /forms         → Submissions
        ├── /payments      → Paystack
        ├── /domains       → DNS verification
        └── /ai            → Claude API (Anthropic)

Database: Supabase (PostgreSQL)
  ├── users
  ├── pages
  ├── page_views + page_stats_daily
  ├── form_submissions
  ├── custom_domains
  ├── subscriptions + payment_events
  └── ai_generations + ai_usage
```

---

## 9. Post-Launch Checklist

- [ ] Supabase RLS policies verified
- [ ] Paystack webhook verified with test payment
- [ ] Wildcard subdomain DNS configured
- [ ] Anthropic API key set (for AI generator)
- [ ] CORS configured for production domains
- [ ] Rate limiting tuned for production
- [ ] Error monitoring set up (e.g. Sentry)
- [ ] Cron job for expired plan downgrade deployed
