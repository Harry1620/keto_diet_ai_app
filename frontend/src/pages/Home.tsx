import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

function Home() {
  const navigate = useNavigate();
  const [dietEnabled, setDietEnabled] = useState(true);
  const [mentalEnabled, setMentalEnabled] = useState(true);

  const handleCardClick = (path: string, enabled: boolean) => {
    if (enabled) {
      navigate(path);
    }
  };

  return (
    <div className="home-page">
      <div className="home-header">
        <h1 className="home-title">Welcome</h1>
        <p className="home-subtitle">Your wellness dashboard</p>
      </div>

      <div className="dashboard-grid">
        {/* Diet Planner Card */}
        <div
          className={`dashboard-card ${!dietEnabled ? "card-disabled" : ""}`}
          onClick={() => handleCardClick("/diet", dietEnabled)}
        >
          <div className="card-header">
            <span className="card-icon">🥗</span>
            <label className="toggle-switch" onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={dietEnabled}
                onChange={(e) => setDietEnabled(e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <h2 className="card-title">Diet Planner</h2>
          <p className="card-desc">
            Plan your meals and track your nutrition goals
          </p>
          <div className="card-footer">
            <span className="card-status">
              {dietEnabled ? "Active" : "Disabled"}
            </span>
          </div>
        </div>

        {/* Mental Health Card */}
        <div
          className={`dashboard-card ${!mentalEnabled ? "card-disabled" : ""}`}
          onClick={() => handleCardClick("/mental", mentalEnabled)}
        >
          <div className="card-header">
            <span className="card-icon">🧘</span>
            <label className="toggle-switch" onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={mentalEnabled}
                onChange={(e) => setMentalEnabled(e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <h2 className="card-title">Mental Health</h2>
          <p className="card-desc">
            Track your mood and practice mindfulness
          </p>
          <div className="card-footer">
            <span className="card-status">
              {mentalEnabled ? "Active" : "Disabled"}
            </span>
          </div>
        </div>

        {/* Progress Card (Placeholder) */}
        <div className="dashboard-card placeholder-card">
          <div className="card-header">
            <span className="card-icon">📊</span>
          </div>
          <h2 className="card-title">Progress</h2>
          <p className="card-desc">
            View your stats and achievements
          </p>
          <div className="card-footer">
            <span className="card-status coming-soon">Coming Soon</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
