import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';

const router = Router();

const VALID_PLANS = new Set(['starter', 'professional', 'enterprise']);
const VALID_PRACTITIONER_TYPES = new Set([
  'coach',
  'doctor',
  'nutritionist',
  'other',
]);

router.get('/me', requireAuth, async (req, res) => {
  const userId = req.user!.id;

  const [{ data: profile, error: profileError }, { data: memberships, error: membershipsError }] =
    await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('id, full_name, phone, practitioner_type')
        .eq('id', userId)
        .single(),
      supabaseAdmin
        .from('memberships')
        .select(`
          id,
          role,
          organization_id,
          workspace_id,
          organizations (id, name, slug, plan),
          workspaces (id, name, is_default)
        `)
        .eq('user_id', userId),
    ]);

  if (profileError) {
    res.status(500).json({ error: 'Unable to load profile' });
    return;
  }

  if (membershipsError) {
    res.status(500).json({ error: 'Unable to load memberships' });
    return;
  }

  res.json({
    user: {
      id: req.user!.id,
      email: req.user!.email,
    },
    profile,
    memberships: memberships ?? [],
  });
});

router.post('/organizations', requireAuth, async (req, res) => {
  const organizationName =
    typeof req.body.organizationName === 'string'
      ? req.body.organizationName.trim()
      : '';
  const buyerName =
    typeof req.body.buyerName === 'string' ? req.body.buyerName.trim() : '';
  const practitionerType =
    typeof req.body.practitionerType === 'string'
      ? req.body.practitionerType
      : '';
  const plan = typeof req.body.plan === 'string' ? req.body.plan : '';

  if (organizationName.length < 2 || organizationName.length > 120) {
    res
      .status(400)
      .json({ error: 'Organization name must be between 2 and 120 characters' });
    return;
  }

  if (buyerName.length < 2 || buyerName.length > 100) {
    res
      .status(400)
      .json({ error: 'Your name must be between 2 and 100 characters' });
    return;
  }

  if (!VALID_PRACTITIONER_TYPES.has(practitionerType)) {
    res.status(400).json({ error: 'Invalid practitioner type' });
    return;
  }

  if (!VALID_PLANS.has(plan)) {
    res.status(400).json({ error: 'Invalid subscription plan' });
    return;
  }

  const { data, error } = await supabaseAdmin.rpc(
    'create_organization_for_user',
    {
      target_user_id: req.user!.id,
      organization_name: organizationName,
      buyer_name: buyerName,
      buyer_practitioner_type: practitionerType,
      selected_plan: plan,
    },
  );

  if (error) {
    console.error('Organization onboarding failed:', error);
    res.status(500).json({ error: 'Unable to create organization' });
    return;
  }

  res.status(data?.created ? 201 : 200).json(data);
});

export default router;
