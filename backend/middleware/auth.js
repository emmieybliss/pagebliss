const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Attach user to req.user if valid Supabase token
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Fetch full user profile
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    req.user = { ...user, ...profile };
    next();
  } catch (err) {
    next(err);
  }
};

// Check plan level (free < pro < business)
const requirePlan = (minPlan) => {
  const hierarchy = { free: 0, pro: 1, business: 2 };
  return (req, res, next) => {
    const userLevel = hierarchy[req.user?.plan] ?? 0;
    const required = hierarchy[minPlan] ?? 0;
    if (userLevel < required) {
      return res.status(403).json({
        error: `This feature requires the ${minPlan} plan or higher.`,
        upgrade_required: true,
        current_plan: req.user?.plan,
        required_plan: minPlan
      });
    }
    next();
  };
};

module.exports = { authenticate, requirePlan };
