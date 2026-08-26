/**
 * SIMPLE THEME CONTEXT
 * Provides Light / Dark / System theme switching
 */

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system' | 'time';

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

const THEME_KEY = 'wellness-theme';
const TIME_DARK_START_HOUR = 19;
const TIME_LIGHT_START_HOUR = 6;
const ThemeContext = createContext<ThemeContextType | null>(null);

// Light theme colors
const LIGHT = {
  bgMain: '#fafbfc',
  cardBg: '#ffffff',
  textMain: '#1a1a2e',
  textMuted: '#64748b',
  accent: '#10b981',
  accent2: '#6366f1',
  accent3: '#f472b6',
  softBg: '#f0fdf4',
  ringBg: '#e2e8f0',
  gradientStart: '#10b981',
  gradientMid: '#6366f1',
  gradientEnd: '#ec4899',
  navBgMobile: '#ffffff',
  navBgDesktop: 'rgba(255, 255, 255, 0.98)',
  navBorderMobile: 'rgba(0, 0, 0, 0.06)',
  navBorderDesktop: 'rgba(0, 0, 0, 0.06)',
};

// Dark theme colors
const DARK = {
  bgMain: '#0a0a0f',
  cardBg: '#12121a',
  textMain: '#f1f5f9',
  textMuted: '#94a3b8',
  accent: '#34d399',
  accent2: '#818cf8',
  accent3: '#f9a8d4',
  softBg: '#0d1f17',
  ringBg: '#1e293b',
  gradientStart: '#34d399',
  gradientMid: '#818cf8',
  gradientEnd: '#f472b6',
  navBgMobile: '#0a0a0f',
  navBgDesktop: 'rgba(10, 10, 15, 0.98)',
  navBorderMobile: 'rgba(255, 255, 255, 0.1)',
  navBorderDesktop: 'rgba(255, 255, 255, 0.08)',
};

// Apply theme by setting CSS variables directly
function applyTheme(isDark: boolean, selectedTheme?: ThemeMode) {
  const resolvedTheme = isDark ? 'dark' : 'light';
  const colors = isDark ? DARK : LIGHT;
  const root = document.documentElement;
  
  root.style.setProperty('--bg-main', colors.bgMain);
  root.style.setProperty('--card-bg', colors.cardBg);
  root.style.setProperty('--text-main', colors.textMain);
  root.style.setProperty('--text-muted', colors.textMuted);
  root.style.setProperty('--accent', colors.accent);
  root.style.setProperty('--accent-2', colors.accent2);
  root.style.setProperty('--accent-3', colors.accent3);
  root.style.setProperty('--soft-bg', colors.softBg);
  root.style.setProperty('--ring-bg', colors.ringBg);
  root.style.setProperty('--gradient-start', colors.gradientStart);
  root.style.setProperty('--gradient-mid', colors.gradientMid);
  root.style.setProperty('--gradient-end', colors.gradientEnd);
  root.style.setProperty('--nav-bg-mobile', colors.navBgMobile);
  root.style.setProperty('--nav-bg-desktop', colors.navBgDesktop);
  root.style.setProperty('--nav-border-mobile', colors.navBorderMobile);
  root.style.setProperty('--nav-border-desktop', colors.navBorderDesktop);
  
  // Also set hero-bg
  if (isDark) {
    root.style.setProperty('--hero-bg', 'linear-gradient(135deg, #0d1f17 0%, #0f172a 50%, #1a0a1a 100%)');
  } else {
    root.style.setProperty('--hero-bg', 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 50%, #fdf4ff 100%)');
  }
  
  // Set data attributes for CSS and verification.
  root.setAttribute('data-theme', resolvedTheme);
  root.setAttribute('data-resolved-theme', resolvedTheme);
  if (selectedTheme) {
    root.setAttribute('data-theme-mode', selectedTheme);
  }
}

// Check system preference
function systemIsDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function timeIsDark(date = new Date()) {
  const hour = date.getHours();
  return hour >= TIME_DARK_START_HOUR || hour < TIME_LIGHT_START_HOUR;
}

function resolveIsDark(theme: ThemeMode) {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (theme === 'time') return timeIsDark();
  return systemIsDark();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Load from localStorage
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system' || saved === 'time') return saved;
    } catch {
      // Ignore storage access errors (private mode / blocked storage).
    }
    return 'system';
  });

  // Apply theme whenever it changes
  useEffect(() => {
    applyTheme(resolveIsDark(theme), theme);
  }, [theme]);

  // Listen for system changes when in system mode
  useEffect(() => {
    if (theme !== 'system') return;
    
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => applyTheme(e.matches, 'system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  // Refresh theme when using time mode (cross hour boundary)
  useEffect(() => {
    if (theme !== 'time') return;

    const update = () => applyTheme(timeIsDark(), 'time');
    update();

    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, [theme]);

  // Save and set theme
  const setTheme = (newTheme: ThemeMode) => {
    try {
      localStorage.setItem(THEME_KEY, newTheme);
    } catch {
      // Ignore storage write errors and still update in-memory theme.
    }
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
