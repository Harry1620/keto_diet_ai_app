import type {
  AthleteProfile,
  CheckInResult,
  LatestScoreResult,
  PerformanceCheckIn,
  ProfileResult,
  ScoreHistoryResult,
  SportsGoal,
  SportsStats,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ATHLETE_PROFILE_KEY = 'sports:athlete-profile';
const ATHLETE_HISTORY_KEY = 'sports:score-history';

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

function writeLocal<T>(key: string, value: T): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(key, JSON.stringify(value));
}

function readLocal<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(key);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function fetchSportsGoals(): Promise<SportsGoal[]> {
  const res = await fetch(`${API_BASE}/api/sports/goals`);
  if (!res.ok) throw new Error('Failed to fetch goals');
  const data = await res.json();
  return data.goals || [];
}

export async function saveSportsGoals(goals: SportsGoal[]): Promise<SportsGoal[]> {
  const res = await fetch(`${API_BASE}/api/sports/goals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ goals }),
  });
  if (!res.ok) throw new Error('Failed to save goals');
  const data = await res.json();
  return data.goals || [];
}

export async function fetchSportsStats(): Promise<SportsStats> {
  const res = await fetch(`${API_BASE}/api/sports/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  const data = await res.json();
  return data.stats;
}

export async function fetchAthleteProfile(): Promise<AthleteProfile | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sports/profile`);
    if (!res.ok) throw new Error('Failed to fetch profile');

    const data = (await res.json()) as ProfileResult;
    if (data.profile) {
      writeLocal(ATHLETE_PROFILE_KEY, data.profile);
      return data.profile;
    }
    return null;
  } catch {
    return readLocal<AthleteProfile>(ATHLETE_PROFILE_KEY);
  }
}

export async function saveAthleteProfile(profile: Partial<AthleteProfile>): Promise<AthleteProfile | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sports/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });

    if (!res.ok) throw new Error('Failed to save profile');

    const data = (await res.json()) as ProfileResult;
    if (data.profile) {
      writeLocal(ATHLETE_PROFILE_KEY, data.profile);
      return data.profile;
    }
    return null;
  } catch {
    const existing = readLocal<AthleteProfile>(ATHLETE_PROFILE_KEY);
    if (!existing) return null;

    const merged: AthleteProfile = {
      ...existing,
      ...profile,
      userId: existing.userId,
    };
    writeLocal(ATHLETE_PROFILE_KEY, merged);
    return merged;
  }
}

export async function submitPerformanceCheckIn(checkIn: PerformanceCheckIn): Promise<CheckInResult> {
  try {
    const res = await fetch(`${API_BASE}/api/sports/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(checkIn),
    });

    const data = (await res.json()) as CheckInResult;
    if (!res.ok) {
      return {
        success: false,
        errors: data.errors || (data.error ? [data.error] : ['Failed to submit check-in']),
        error: data.error,
      };
    }

    if (data.success && data.score) {
      const history = readLocal<ScoreHistoryResult>(ATHLETE_HISTORY_KEY);
      const existingHistory = history?.history || [];
      const deduped = existingHistory.filter((item) => item.weekStart !== data.score?.weekStart);
      const nextHistory = [...deduped, data.score].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
      writeLocal(ATHLETE_HISTORY_KEY, { success: true, history: nextHistory, weeks: 4 });
    }

    return data;
  } catch {
    return {
      success: false,
      errors: ['Network error. Please try again.'],
    };
  }
}

export async function fetchLatestSportsScore(): Promise<LatestScoreResult> {
  try {
    const res = await fetch(`${API_BASE}/api/sports/scores/latest`);
    const data = (await res.json()) as LatestScoreResult;

    if (!res.ok) {
      return {
        success: false,
        error: data.error || 'No score found',
      };
    }

    if (data.score) {
      const history = readLocal<ScoreHistoryResult>(ATHLETE_HISTORY_KEY);
      const existingHistory = history?.history || [];
      const deduped = existingHistory.filter((item) => item.weekStart !== data.score?.weekStart);
      const nextHistory = [...deduped, data.score].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
      writeLocal(ATHLETE_HISTORY_KEY, { success: true, history: nextHistory, weeks: 4 });
    }

    return data;
  } catch {
    const history = readLocal<ScoreHistoryResult>(ATHLETE_HISTORY_KEY);
    const localLatest = history?.history?.[history.history.length - 1];
    if (localLatest) {
      return { success: true, score: localLatest };
    }
    return {
      success: false,
      error: 'Unable to fetch latest score',
    };
  }
}

export async function fetchSportsScoreHistory(weeks = 4): Promise<ScoreHistoryResult> {
  try {
    const res = await fetch(`${API_BASE}/api/sports/scores/history?weeks=${weeks}`);
    const data = (await res.json()) as ScoreHistoryResult;
    if (!res.ok) {
      throw new Error('Failed to fetch score history');
    }

    writeLocal(ATHLETE_HISTORY_KEY, data);
    return data;
  } catch {
    const local = readLocal<ScoreHistoryResult>(ATHLETE_HISTORY_KEY);
    if (local) {
      const trimmed = local.history.slice(-weeks);
      return {
        success: true,
        history: trimmed,
        weeks,
      };
    }

    return {
      success: false,
      history: [],
      weeks,
    };
  }
}
