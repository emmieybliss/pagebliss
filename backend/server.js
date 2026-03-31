require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const pagesRoutes = require('./routes/pages');
const analyticsRoutes = require('./routes/analytics');
const formsRoutes = require('./routes/forms');
const paymentsRoutes = require('./routes/payments');
const domainsRoutes = require('./routes/domains');
const aiRoutes = require('./routes/ai');
const publishRoutes = require('./routes/publish');

const app = express();

// ── Security ──────────────────────────────
app.use(helmet());
app.use(cors({
  origin: [process.env.FRONTEND_URL, /\.pagebliss\.co$/],
  credentials: true
}));

// Raw body for Paystack webhook signature verification
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

// ── Rate Limiting ─────────────────────────
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many attempts, try again later.' } });
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 5 });

app.use('/api/', apiLimiter);
app.use('/api/auth/', authLimiter);
app.use('/api/ai/', aiLimiter);

// ── Routes ────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/pages', pagesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/domains', domainsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/p', publishRoutes);          // Public page renderer

// ── Health Check ──────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ── Error Handler ─────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 PageBliss API running on port ${PORT}`));

module.exports = app;
