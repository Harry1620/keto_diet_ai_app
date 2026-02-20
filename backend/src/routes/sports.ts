import { Router, Request, Response } from 'express';
import { SportsGoal, SportsStats } from '../types';

const router = Router();

// In-memory store for demo; replace with DB later
let goalsStore: SportsGoal[] = [
  { id: 'g1', title: 'Cardio minutes', target: 180, unit: 'min', current: 120 },
  { id: 'g2', title: 'Strength sessions', target: 4, unit: 'sessions', current: 2 },
  { id: 'g3', title: 'Mobility days', target: 3, unit: 'days', current: 1 },
];

const statsStore: SportsStats = {
  weeklyMinutes: 245,
  calories: 1850,
  sessions: 5,
  pr: '5K in 26:40',
};

// GET goals
router.get('/goals', (_req: Request, res: Response) => {
  res.json({ goals: goalsStore });
});

// POST goals (replace entire list)
router.post('/goals', (req: Request, res: Response) => {
  const { goals } = req.body as { goals: SportsGoal[] };
  if (!Array.isArray(goals)) {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  goalsStore = goals.map((g) => ({ ...g, current: Number(g.current) || 0, target: Number(g.target) || 0 }));
  res.json({ goals: goalsStore });
});

// GET stats
router.get('/stats', (_req: Request, res: Response) => {
  res.json({ stats: statsStore });
});

export default router;
