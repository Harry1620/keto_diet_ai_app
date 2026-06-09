import type { NextFunction, Request, Response } from 'express';
import { supabaseAuth } from '../config/supabase';

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.header('authorization');

  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const accessToken = authorization.slice('Bearer '.length).trim();

  if (!accessToken) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const {
    data: { user },
    error,
  } = await supabaseAuth.auth.getUser(accessToken);

  if (error || !user) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  req.user = user;
  req.accessToken = accessToken;
  next();
}
