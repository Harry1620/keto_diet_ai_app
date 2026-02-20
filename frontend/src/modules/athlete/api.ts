import type { SportsGoal, SportsStats } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'https://keto-diet-api.onrender.com';

export async function fetchSportsGoals(): Promise<SportsGoal[]> {
  const res = await fetch(`${API_BASE}/sports/goals`);
  if (!res.ok) throw new Error('Failed to fetch goals');
  const data = await res.json();
  return data.goals || [];
}

export async function saveSportsGoals(goals: SportsGoal[]): Promise<SportsGoal[]> {
  const res = await fetch(`${API_BASE}/sports/goals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ goals }),
  });
  if (!res.ok) throw new Error('Failed to save goals');
  const data = await res.json();
  return data.goals || [];
}

export async function fetchSportsStats(): Promise<SportsStats> {
  const res = await fetch(`${API_BASE}/sports/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  const data = await res.json();
  return data.stats;
}
