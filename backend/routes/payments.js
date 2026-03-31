const express = require('express');
const router = express.Router();
const axios = require('axios');
const crypto = require('crypto');
const supabase = require('../db/client');
const { authenticate } = require('../middleware/auth');

const PAYSTACK_BASE = 'https://api.paystack.co';
const paystackHeaders = {
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  'Content-Type': 'application/json'
};

// Plan pricing in kobo (NGN × 100)
const PLANS = {
  pro_monthly:      { amount: 350000,  code: process.env.PAYSTACK_PRO_MONTHLY_PLAN,      label: 'Pro Monthly' },
  pro_yearly:       { amount: 2940000, code: process.env.PAYSTACK_PRO_YEARLY_PLAN,        label: 'Pro Yearly' },
  business_monthly: { amount: 1200000, code: process.env.PAYSTACK_BUSINESS_MONTHLY_PLAN,  label: 'Business Monthly' },
  business_yearly:  { amount: 10080000,code: process.env.PAYSTACK_BUSINESS_YEARLY_PLAN,   label: 'Business Yearly' }
};

// ── Initialize Payment ────────────────────
// POST /api/payments/initialize
router.post('/initialize', authenticate, async (req, res, next) => {
  try {
    const { plan_key } = req.body; // e.g. "pro_monthly"
    const plan = PLANS[plan_key];
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });

    const planType = plan_key.startsWith('pro') ? 'pro' : 'business';

    const payload = {
      email: req.user.email,
      amount: plan.amount,
      plan: plan.code,
      callback_url: `${process.env.FRONTEND_URL}/dashboard/billing/success`,
      metadata: {
        user_id: req.user.id,
        plan_key,
        plan_type: planType,
        cancel_action: `${process.env.FRONTEND_URL}/dashboard/billing`
      },
      channels: ['card', 'bank', 'ussd', 'bank_transfer', 'mobile_money']
    };

    const { data } = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, payload, { headers: paystackHeaders });
    
    res.json({
      authorization_url: data.data.authorization_url,
      access_code: data.data.access_code,
      reference: data.data.reference
    });
  } catch (err) {
    next(err);
  }
});

// ── Verify Payment ────────────────────────
// GET /api/payments/verify/:reference
router.get('/verify/:reference', authenticate, async (req, res, next) => {
  try {
    const { data } = await axios.get(
      `${PAYSTACK_BASE}/transaction/verify/${req.params.reference}`,
      { headers: paystackHeaders }
    );

    if (data.data.status !== 'success') {
      return res.status(400).json({ error: 'Payment not successful', status: data.data.status });
    }

    const meta = data.data.metadata;
    if (meta.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({ verified: true, plan: meta.plan_type });
  } catch (err) {
    next(err);
  }
});

// ── Get Billing Info ──────────────────────
// GET /api/payments/billing
router.get('/billing', authenticate, async (req, res, next) => {
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('status', 'active')
      .single();

    const { data: events } = await supabase
      .from('payment_events')
      .select('event_type, amount, currency, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    res.json({
      plan: req.user.plan,
      plan_expires_at: req.user.plan_expires_at,
      subscription: sub || null,
      payment_history: events || []
    });
  } catch (err) {
    next(err);
  }
});

// ── Cancel Subscription ───────────────────
// POST /api/payments/cancel
router.post('/cancel', authenticate, async (req, res, next) => {
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('status', 'active')
      .single();

    if (!sub) return res.status(404).json({ error: 'No active subscription found' });

    // Cancel on Paystack
    await axios.post(
      `${PAYSTACK_BASE}/subscription/disable`,
      { code: sub.paystack_subscription_code, token: sub.paystack_email_token },
      { headers: paystackHeaders }
    );

    // Update DB
    await supabase.from('subscriptions').update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString()
    }).eq('id', sub.id);

    res.json({ message: 'Subscription cancelled. Your plan remains active until the billing period ends.' });
  } catch (err) {
    next(err);
  }
});

// ── Paystack Webhook ──────────────────────
// POST /api/payments/webhook
router.post('/webhook', async (req, res, next) => {
  try {
    // Verify webhook signature
    const hash = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(req.body)
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const event = JSON.parse(req.body);
    console.log(`📦 Paystack webhook: ${event.event}`);

    // Always acknowledge immediately
    res.sendStatus(200);

    // Process async
    await handleWebhookEvent(event);
  } catch (err) {
    console.error('Webhook error:', err);
  }
});

async function handleWebhookEvent(event) {
  const data = event.data;

  // Log event
  const userId = data.metadata?.user_id || await getUserIdByEmail(data.customer?.email);

  await supabase.from('payment_events').insert({
    user_id: userId,
    event_type: event.event,
    reference: data.reference,
    amount: data.amount,
    currency: data.currency,
    metadata: data
  });

  switch (event.event) {

    case 'charge.success': {
      if (!userId) break;
      const planKey = data.metadata?.plan_key;
      const planType = data.metadata?.plan_type;
      if (!planType) break;

      const isYearly = planKey?.includes('yearly');
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + (isYearly ? 12 : 1));

      // Update user plan
      await supabase.from('users').update({
        plan: planType,
        plan_expires_at: expiresAt.toISOString()
      }).eq('id', userId);

      // Upsert subscription
      await supabase.from('subscriptions').upsert({
        user_id: userId,
        paystack_subscription_code: data.subscription_code,
        plan: planType,
        status: 'active',
        amount: data.amount,
        currency: data.currency,
        billing_cycle: isYearly ? 'yearly' : 'monthly',
        current_period_start: new Date().toISOString(),
        current_period_end: expiresAt.toISOString()
      }, { onConflict: 'user_id' });

      console.log(`✅ Plan upgraded: ${userId} → ${planType}`);
      break;
    }

    case 'subscription.disable':
    case 'subscription.not_renew': {
      if (!userId) break;
      await supabase.from('subscriptions').update({ status: 'cancelled' }).eq('user_id', userId);
      // Plan stays active until expires_at; a cron job handles downgrade
      console.log(`⚠️ Subscription cancelled: ${userId}`);
      break;
    }

    case 'invoice.payment_failed': {
      if (!userId) break;
      console.log(`❌ Payment failed: ${userId}`);
      // TODO: send email notification
      break;
    }
  }
}

async function getUserIdByEmail(email) {
  if (!email) return null;
  const { data } = await supabase.from('users').select('id').eq('email', email).single();
  return data?.id || null;
}

module.exports = router;
