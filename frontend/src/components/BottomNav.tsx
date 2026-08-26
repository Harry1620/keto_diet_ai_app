import { Dumbbell, Heart, Home, Utensils } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { getEnabledFeatures } from '../config/features';
import '../App.css';

const featureIcons: Record<string, React.ReactNode> = {
  mealPlanner: <Utensils aria-hidden="true" />,
  mentalHealth: <Heart aria-hidden="true" />,
  athleteModule: <Dumbbell aria-hidden="true" />,
};

function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <div className="bottom-nav-inner">
        <div className="primary-nav-links">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-active' : ''}`
            }
            end
          >
            <span className="nav-icon"><Home aria-hidden="true" /></span>
            <span className="nav-label">Home</span>
          </NavLink>

          {getEnabledFeatures().map((feature) => (
            <NavLink
              key={feature.id}
              to={feature.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-active' : ''}`
              }
            >
              <span className="nav-icon">{featureIcons[feature.id]}</span>
              <span className="nav-label">{feature.navLabel}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default BottomNav;
