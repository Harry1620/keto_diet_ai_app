/**
 * ==============================================================================
 * ATHLETE PAGE - PLACEHOLDER
 * ==============================================================================
 * 
 * PLACEHOLDER - NOT IMPLEMENTED
 * 
 * ==============================================================================
 */

import '../../App.css';

function AthletePage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <span className="page-icon">🏃</span>
        <h1 className="page-title">Athlete Mode</h1>
      </div>
      
      <div className="page-card">
        <div className="placeholder-banner">
          <h2>🚧 Coming Soon</h2>
          <p>
            Track your progress and get guidance for improvement.
          </p>
          <ul className="feature-preview-list">
            <li>📊 Progress tracking</li>
            <li>🎯 Goal setting</li>
            <li>🥗 Diet optimization</li>
            <li>💪 Recovery guidance</li>
          </ul>
          <p className="disclaimer">
            <em>Note: This is general wellness guidance, not medical advice.</em>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AthletePage;
