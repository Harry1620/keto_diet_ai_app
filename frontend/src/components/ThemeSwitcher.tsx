/**
 * THEME SWITCHER - Simple dropdown for Light/Dark/System
 */

import { useState, useEffect, useRef } from 'react';
import { useTheme, type ThemeMode } from '../context';
import '../App.css';

const OPTIONS: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: 'L' },
  { value: 'dark', label: 'Dark', icon: 'D' },
  { value: 'system', label: 'Auto', icon: 'A' },
  { value: 'time', label: 'Time', icon: 'T' },
];

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = OPTIONS.find(o => o.value === theme) || OPTIONS[2];

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!open) return;
    
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const handleThemeChange = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    setOpen(false);
  };

  return (
    <div className="theme-switcher" ref={ref}>
      <button 
        className="theme-toggle-btn"
        onClick={() => setOpen(!open)}
        type="button"
        aria-label="Change theme"
        aria-expanded={open}
      >
        <span className="theme-icon">{current.icon}</span>
        <span className="theme-label">{current.label}</span>
        <span className="theme-chevron">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="theme-dropdown">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`theme-option ${theme === opt.value ? 'theme-option-active' : ''}`}
              onClick={() => handleThemeChange(opt.value)}
            >
              <span className="theme-option-icon">{opt.icon}</span>
              <span className="theme-option-label">{opt.label}</span>
              {theme === opt.value && <span className="theme-check">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ThemeSwitcher;
