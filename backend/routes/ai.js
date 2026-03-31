const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');
const supabase = require('../db/client');
const { authenticate, requirePlan } = require('../middleware/auth');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// AI usage limits per plan
const AI_LIMITS = { free: 3, pro: 30, business: 100 };

// ── Generate Page with AI ─────────────────
// POST /api/ai/generate
router.post('/generate', authenticate, async (req, res, next) => {
  try {
    const { prompt, style = 'modern', color_scheme = 'auto' } = req.body;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });
    if (prompt.length > 500) return res.status(400).json({ error: 'Prompt too long (max 500 chars)' });

    // Check usage limits
    const month = new Date().toISOString().slice(0, 7);
    const { data: usage } = await supabase
      .from('ai_usage')
      .select('count')
      .eq('user_id', req.user.id)
      .eq('month', month)
      .single();

    const usedCount = usage?.count || 0;
    const limit = AI_LIMITS[req.user.plan] || 3;

    if (usedCount >= limit) {
      return res.status(429).json({
        error: `AI generation limit reached (${limit}/month on ${req.user.plan} plan).`,
        upgrade_required: req.user.plan !== 'business',
        used: usedCount,
        limit
      });
    }

    const systemPrompt = `You are PageBliss AI, a landing page content generator.
Your task is to generate landing page content as a structured JSON object that represents page sections.
The JSON must follow this exact structure and be valid JSON only — no markdown, no explanation.

{
  "title": "Page title",
  "meta_description": "SEO description under 160 chars",
  "sections": [
    {
      "type": "hero",
      "heading": "Main headline",
      "subheading": "Supporting text (1-2 sentences)",
      "cta_text": "Button label",
      "cta_url": "#"
    },
    {
      "type": "features",
      "heading": "Section heading",
      "items": [
        { "icon": "emoji", "title": "Feature name", "description": "1-2 sentence description" }
      ]
    },
    {
      "type": "testimonials",
      "heading": "What people say",
      "items": [
        { "quote": "testimonial text", "author": "Name", "role": "Title" }
      ]
    },
    {
      "type": "cta",
      "heading": "Final CTA headline",
      "subheading": "Supporting text",
      "cta_text": "Button label",
      "cta_url": "#contact"
    },
    {
      "type": "contact",
      "heading": "Get in touch",
      "fields": ["name", "email", "message"]
    }
  ],
  "suggested_colors": {
    "primary": "#hex",
    "secondary": "#hex",
    "accent": "#hex",
    "background": "#hex",
    "text": "#hex"
  }
}

Always include: hero, features (3-4 items), and cta sections minimum.
Make content specific and compelling for the described business — avoid generic filler text.
Style preference: ${style}. Color scheme: ${color_scheme}.
Respond with ONLY valid JSON.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: `Generate a landing page for: ${prompt}` }]
    });

    const rawText = message.content[0].text.trim();

    let pageData;
    try {
      pageData = JSON.parse(rawText);
    } catch (parseErr) {
      // Try to extract JSON from response
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        pageData = JSON.parse(match[0]);
      } else {
        throw new Error('AI returned invalid JSON');
      }
    }

    const tokensUsed = message.usage.input_tokens + message.usage.output_tokens;

    // Log generation
    await supabase.from('ai_generations').insert({
      user_id: req.user.id,
      prompt,
      result: pageData,
      tokens_used: tokensUsed
    });

    // Increment usage
    await supabase.from('ai_usage').upsert({
      user_id: req.user.id,
      month,
      count: usedCount + 1
    }, { onConflict: 'user_id,month' });

    res.json({
      page: pageData,
      usage: { used: usedCount + 1, limit, remaining: limit - usedCount - 1 }
    });
  } catch (err) {
    next(err);
  }
});

// ── Improve existing content ───────────────
// POST /api/ai/improve
router.post('/improve', authenticate, requirePlan('pro'), async (req, res, next) => {
  try {
    const { text, instruction } = req.body;
    if (!text || !instruction) return res.status(400).json({ error: 'text and instruction required' });

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: `Improve this landing page text based on the instruction. Return ONLY the improved text, nothing else.\n\nOriginal: "${text}"\n\nInstruction: ${instruction}`
      }]
    });

    res.json({ improved: message.content[0].text.trim() });
  } catch (err) {
    next(err);
  }
});

// ── Get AI Usage Stats ────────────────────
// GET /api/ai/usage
router.get('/usage', authenticate, async (req, res) => {
  const month = new Date().toISOString().slice(0, 7);
  const { data } = await supabase
    .from('ai_usage')
    .select('count')
    .eq('user_id', req.user.id)
    .eq('month', month)
    .single();

  const used = data?.count || 0;
  const limit = AI_LIMITS[req.user.plan] || 3;

  res.json({ used, limit, remaining: Math.max(0, limit - used), month });
});

module.exports = router;
