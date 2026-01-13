/**
 * ==============================================================================
 * THEME SWITCHER COMPONENT
 * ==============================================================================
 * 
 * Allows users to switch between Light, Dark, and System themes.
 * Persists preference in localStorage.
 * 
 * MODES:
 * - light: Always light theme
 * - dark: Always dark theme  
 * - system: Follows OS preference
 * 
 * ==============================================================================
 */

import { useState, useEffect } from 'react';
import '../App.css';

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'wellness-app-theme';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'system', label: 'Auto', icon: '💻' },
];

function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [isOpen, setIsOpen] = useState(false);

  // Load saved theme on mount
  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (saved && ['light', 'dark', 'system'].includes(saved)) {
      setTheme(saved);
    }
  }, []);

  // Apply theme when it changes
  useEffect(() => {
    const root = document.documentElement;
    
    const applyTheme = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('theme-dark');
      } else {
        root.classList.remove('theme-dark');
      }
    };

    if (theme === 'system') {
      // Follow system preference
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(mediaQuery.matches);
      
      const handler = (e: MediaQueryListEvent) => applyTheme(e.matches);
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    } else {
      applyTheme(theme === 'dark');
    }
  }, [theme]);

  const handleSelect = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
    setIsOpen(false);
  };

  const currentOption = THEME_OPTIONS.find(opt => opt.value === theme)!;

  return (
    <div className="theme-switcher">
      <button 
        className="theme-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Change theme"
      >
        <span className="theme-icon">{currentOption.icon}</span>
        <span className="theme-label">{currentOption.label}</span>
        <span className="theme-chevron">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <>
          <div className="theme-backdrop" onClick={() => setIsOpen(false)} />
          <div className="theme-dropdown">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.value}
                className={`theme-option ${theme === option.value ? 'theme-option-active' : ''}`}
                onClick={() => handleSelect(option.value)}
              >
                <span className="theme-option-icon">{option.icon}</span>
                <span className="theme-option-label">{option.label}</span>
                {theme === option.value && <span className="theme-check">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ThemeSwitcher;
