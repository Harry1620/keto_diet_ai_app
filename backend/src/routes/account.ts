import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';

const router = Router();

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

export default router;
