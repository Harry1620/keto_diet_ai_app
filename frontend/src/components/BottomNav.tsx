/**
 * ==============================================================================
 * BOTTOM NAVIGATION
 * ==============================================================================
 * 
 * Fixed bottom navigation bar for mobile-first design.
 * Styled like modern mobile apps (iOS/Android tab bars).
 * 
 * BEHAVIOR:
 * - Always visible at bottom of screen
 * - Highlights active route with accent color
 * - Only shows ENABLED features (coming-soon features hidden from nav)
 * - Smooth transitions and subtle animations
 * 
 * DESIGN:
 * - Glassmorphism effect (blur + transparency)
 * - Icons with labels
 * - Active state with scale + color change
 * 
 * ==============================================================================
 */

import { NavLink } from 'react-router-dom';
import { getEnabledFeatures } from '../config/features';
import '../App.css';

function BottomNav() {
  // Get only enabled features for navigation
  // Coming-soon features are NOT shown in nav bar
  const enabledFeatures = getEnabledFeatures();

  return (
    <nav className="bottom-nav" role="navigation" aria-label="Main navigation">
      {/* Home tab - always shown */}
      <NavLink
        to="/"
        className={({ isActive }) =>
          `nav-tab ${isActive ? 'nav-tab-active' : ''}`
        }
        end
      >
        <span className="nav-tab-icon">🏠</span>
        <span className="nav-tab-label">Home</span>
      </NavLink>

      {/* Dynamic tabs for enabled features */}
      {enabledFeatures.map((feature) => (
        <NavLink
          key={feature.id}
          to={feature.path}
          className={({ isActive }) =>
            `nav-tab ${isActive ? 'nav-tab-active' : ''}`
          }
        >
          <span className="nav-tab-icon">{feature.icon}</span>
          <span className="nav-tab-label">
            {/* Shorten long names for mobile */}
            {feature.name.length > 10 
              ? feature.name.split(' ')[0] 
              : feature.name}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}

export default BottomNav;
