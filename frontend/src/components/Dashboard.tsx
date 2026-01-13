/**
 * ==============================================================================
 * DASHBOARD PAGE
 * ==============================================================================
 * 
 * The main navigation hub of the app - designed like modern wellness apps.
 * 
 * DESIGN PRINCIPLES:
 * - Mobile-first layout with soft, rounded cards
 * - Calm colors and gentle animations
 * - Clear visual hierarchy
 * - "Coming soon" features shown but not clickable
 * 
 * FEATURES DISPLAYED:
 * - Active features are clickable and navigate to their pages
 * - "Coming soon" features are shown but greyed out
 * - Premium features show a badge
 * 
 * ==============================================================================
 */

import { useNavigate } from 'react-router-dom';
import { getDashboardFeatures, type FeatureConfig } from '../config/features';
import '../App.css';

/**
 * Individual feature card component
 * Renders differently based on feature status (active vs coming-soon)
 */
function FeatureCard({ feature, onClick }: { feature: FeatureConfig; onClick: () => void }) {
  const isActive = feature.status === 'active';
  const isComingSoon = feature.status === 'coming-soon';
  
  return (
    <div
      className={`feature-card ${isActive ? 'feature-card-active' : ''} ${isComingSoon ? 'feature-card-coming-soon' : ''}`}
      onClick={isActive ? onClick : undefined}
      role={isActive ? 'button' : undefined}
      tabIndex={isActive ? 0 : undefined}
    >
      {/* Card Gradient Accent */}
      <div className={`card-gradient-accent ${feature.id}`} />
      
      {/* Icon + Badges Row */}
      <div className="card-top-row">
        <span className="feature-icon">{feature.icon}</span>
        <div className="card-badges">
          {feature.isPremium && (
            <span className="badge badge-premium">✨ Premium</span>
          )}
          {isComingSoon && (
            <span className="badge badge-soon">Coming Soon</span>
          )}
        </div>
      </div>
      
      {/* Feature Name */}
      <h3 className="feature-name">{feature.name}</h3>
      
      {/* Description */}
      <p className="feature-description">{feature.description}</p>
      
      {/* Action hint for active features */}
      {isActive && (
        <div className="card-action-hint">
          <span>Tap to open →</span>
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  
  // Get features to show on dashboard (includes coming soon)
  const dashboardFeatures = getDashboardFeatures();

  return (
    <div className="dashboard-page">
      {/* ============================================ */}
      {/* HERO SECTION */}
      {/* Warm welcome message with time-based greeting */}
      {/* ============================================ */}
      <div className="dashboard-hero">
        <div className="hero-greeting">
          <span className="hero-emoji">🌿</span>
          <h1 className="hero-title">Welcome Back</h1>
          <p className="hero-subtitle">Your wellness journey continues here</p>
        </div>
      </div>

      {/* ============================================ */}
      {/* FEATURE CARDS GRID */}
      {/* Shows all dashboard features as tappable cards */}
      {/* ============================================ */}
      <div className="features-section">
        <h2 className="section-heading">Your Tools</h2>
        
        <div className="features-grid">
          {dashboardFeatures.map((feature) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              onClick={() => navigate(feature.path)}
            />
          ))}
        </div>
      </div>

      {/* ============================================ */}
      {/* QUICK TIP SECTION */}
      {/* Motivational content to keep users engaged */}
      {/* ============================================ */}
      <div className="tip-section">
        <div className="tip-card">
          <span className="tip-icon">💡</span>
          <div className="tip-content">
            <h4>Daily Tip</h4>
            <p>Small consistent steps lead to lasting change. Start with one healthy meal today!</p>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* FOOTER DISCLAIMER */}
      {/* ============================================ */}
      <div className="dashboard-footer">
        <p>This app supports general wellness — not medical advice.</p>
      </div>
    </div>
  );
}

export default Dashboard;
