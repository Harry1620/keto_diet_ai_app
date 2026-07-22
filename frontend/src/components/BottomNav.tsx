/**
 * ==============================================================================
 * BOTTOM NAVIGATION
 * ==============================================================================
 * 
 * Fixed navigation bar - bottom on mobile, top on desktop.
 * Uses SVG icons for crisp rendering at any size.
 * 
 * ==============================================================================
 */

import { NavLink } from 'react-router-dom';
import { getEnabledFeatures } from '../config/features';
import { useAuth } from '../context';
import TenantNavItem from './TenantNavItem';
import '../App.css';

// SVG Icons (Lucide-style)
const Icons = {
  home: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  meal: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1"/>
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
      <line x1="6" y1="1" x2="6" y2="4"/>
      <line x1="10" y1="1" x2="10" y2="4"/>
      <line x1="14" y1="1" x2="14" y2="4"/>
    </svg>
  ),
  mental: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
    </svg>
  ),
  care: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
  ),
};

// Map feature IDs to icons
const featureIcons: Record<string, React.ReactNode> = {
  mealPlanner: Icons.meal,
  mentalHealth: Icons.mental,
  athleteModule: Icons.mental,
};

function BottomNav() {
  const enabledFeatures = getEnabledFeatures();
  const { user, loading } = useAuth();

  if (loading || !user) return null;

  return (
    <nav className="bottom-nav" role="navigation">
      <div className="bottom-nav-inner">
        <TenantNavItem />
        <div className="primary-nav-links">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-active' : ''}`
            }
            end
          >
            <span className="nav-icon">{Icons.home}</span>
            <span className="nav-label">Home</span>
          </NavLink>

          <NavLink to="/care" className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`}>
            <span className="nav-icon">{Icons.care}</span><span className="nav-label">My care</span>
          </NavLink>

          {enabledFeatures.map((feature) => (
            <NavLink
              key={feature.id}
              to={feature.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-active' : ''}`
              }
            >
              <span className="nav-icon">
                {featureIcons[feature.id] || Icons.home}
              </span>
              <span className="nav-label">
                {feature.name.split(' ')[0]}
              </span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default BottomNav;
