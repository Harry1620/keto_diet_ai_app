/**
 * Main authenticated navigation hub.
 */

import { useNavigate } from 'react-router-dom';
import { getDashboardFeatures, type FeatureConfig } from '../config/features';
import ThemeSwitcher from './ThemeSwitcher';
import '../App.css';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

function FeatureCard({
  feature,
  onClick,
}: {
  feature: FeatureConfig;
  onClick: () => void;
}) {
  const isActive = feature.status === 'active';
  const isComingSoon = feature.status === 'coming-soon';

  return (
    <div
      className={`feature-card ${isActive ? 'feature-card-active' : ''} ${
        isComingSoon ? 'feature-card-coming-soon' : ''
      }`}
      onClick={isActive ? onClick : undefined}
      onKeyDown={
        isActive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') onClick();
            }
          : undefined
      }
      role={isActive ? 'button' : undefined}
      tabIndex={isActive ? 0 : undefined}
      title={feature.notice}
    >
      <div className={`card-gradient-accent ${feature.id}`} />

      <div className="card-top-row">
        <span className="feature-icon">{feature.icon}</span>
        <div className="card-badges">
          {feature.isPremium && (
            <span className="badge badge-premium">Premium</span>
          )}
          {feature.maturity === 'beta' && (
            <span className="badge badge-beta">Beta</span>
          )}
          {isComingSoon && <span className="badge badge-soon">Soon</span>}
        </div>
      </div>

      <h3 className="feature-name">{feature.name}</h3>
      <p className="feature-description">{feature.description}</p>

      {isActive && (
        <div className="card-action-hint">
          <span>Open</span>
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const dashboardFeatures = getDashboardFeatures();
  const activeCount = dashboardFeatures.filter(
    (item) => item.status === 'active',
  ).length;
  const upcomingCount = dashboardFeatures.filter(
    (item) => item.status === 'coming-soon',
  ).length;

  return (
    <div className="dashboard-page">
      <div className="hero-section">
        <div className="hero-topbar">
          <div className="brand-mark">
            <span className="brand-dot"></span>
            <span className="brand-text">nourish</span>
          </div>
          <ThemeSwitcher />
        </div>

        <div className="hero-content">
          <p className="hero-greeting-text">{getGreeting()}</p>
          <h1 className="hero-headline">
            Your body.
            <br />
            <span className="gradient-text">Your rules.</span>
          </h1>
          <p className="hero-tagline">Simple tools for a healthier you</p>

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
              <span className="chip-label">Focus</span>
              <strong>Weekly consistency</strong>
            </div>
          </div>
        </div>

        <div className="hero-orb hero-orb-1"></div>
        <div className="hero-orb hero-orb-2"></div>
      </div>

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

      <div className="insight-section">
        <div className="insight-card">
          <div className="insight-icon">*</div>
          <p className="insight-text">
            Consistency beats perfection. One small step today.
          </p>
        </div>
      </div>

      <div className="dashboard-footer">
        <p>For wellness support - not medical advice</p>
      </div>
    </div>
  );
}

export default Dashboard;
