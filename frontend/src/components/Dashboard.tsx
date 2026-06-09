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
 * - Gradient accents for modern feel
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
import { useAccount } from '../context';
import ThemeSwitcher from './ThemeSwitcher';
import '../App.css';

/**
 * Get time-based greeting
 */
function getGreeting(): { text: string; emoji: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { text: 'Good morning', emoji: '🌅' };
  if (hour < 17) return { text: 'Good afternoon', emoji: '☀️' };
  if (hour < 21) return { text: 'Good evening', emoji: '🌆' };
  return { text: 'Good night', emoji: '🌙' };
}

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
      onKeyDown={isActive ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick();
      } : undefined}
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
            <span className="badge badge-premium">Premium</span>
          )}
          {isComingSoon && (
            <span className="badge badge-soon">Soon</span>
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
          <span>Open →</span>
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const { activeOrganization, activeWorkspace, allOfficesSelected } =
    useAccount();
  const greeting = getGreeting();
  
  // Get features to show on dashboard (includes coming soon)
  const dashboardFeatures = getDashboardFeatures();
  const activeCount = dashboardFeatures.filter((item) => item.status === 'active').length;
  const upcomingCount = dashboardFeatures.filter((item) => item.status === 'coming-soon').length;

  return (
    <div className="dashboard-page">
      {/* ============================================ */}
      {/* HERO SECTION - Minimalist with Gradient */}
      {/* ============================================ */}
      <div className="hero-section">
        {/* Top bar with theme switcher */}
        <div className="hero-topbar">
          <div className="brand-mark">
            <span className="brand-dot"></span>
            <span className="brand-text">nourish</span>
          </div>
          <div className="hero-account-actions">
            <ThemeSwitcher />
          </div>
        </div>

        {/* Main hero content */}
        <div className="hero-content">
          <p className="hero-greeting-text">
            <span className="greeting-emoji">{greeting.emoji}</span>
            {greeting.text}
          </p>
          <h1 className="hero-headline">
            Your body.<br />
            <span className="gradient-text">Your rules.</span>
          </h1>
          <p className="hero-tagline">
            Simple tools for a healthier you
          </p>

          <div className="hero-metrics-row">
            <div className="hero-metric-chip">
              <span className="chip-label">Active</span>
              <strong>{activeCount}</strong>
            </div>
            <div className="hero-metric-chip">
              <span className="chip-label">Soon</span>
              <strong>{upcomingCount}</strong>
            </div>
            <div className="hero-metric-chip">
              <span className="chip-label">Office</span>
              <strong>
                {allOfficesSelected
                  ? 'All offices'
                  : activeWorkspace?.name || 'No office'}
              </strong>
            </div>
          </div>
          {activeOrganization && (
            <p className="hero-tagline">
              {activeOrganization.organization.name} ·{' '}
              {activeOrganization.role}
            </p>
          )}
        </div>

        {/* Decorative gradient orbs */}
        <div className="hero-orb hero-orb-1"></div>
        <div className="hero-orb hero-orb-2"></div>
      </div>

      {/* ============================================ */}
      {/* FEATURE CARDS GRID */}
      {/* ============================================ */}
      <div className="features-section">
        <div className="section-header">
          <h2 className="section-heading">Explore</h2>
          <span className="section-count">{dashboardFeatures.length} tools</span>
        </div>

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
      {/* DAILY INSIGHT - Minimal */}
      {/* ============================================ */}
      <div className="insight-section">
        <div className="insight-card">
          <div className="insight-icon">✦</div>
          <p className="insight-text">
            Consistency beats perfection. One small step today.
          </p>
        </div>
      </div>

      {/* ============================================ */}
      {/* FOOTER */}
      {/* ============================================ */}
      <div className="dashboard-footer">
        <p>For wellness support — not medical advice</p>
      </div>
    </div>
  );
}

export default Dashboard;
