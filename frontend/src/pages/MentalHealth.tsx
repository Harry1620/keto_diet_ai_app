import "../App.css";

function MentalHealth() {
  return (
    <div className="page-container">
      <div className="page-header">
        <span className="page-icon">🧘</span>
        <h1 className="page-title">Mental Health</h1>
      </div>
      <div className="page-card">
        <h2>Your Wellness Journey</h2>
        <p className="page-desc">
          Track your mood, practice mindfulness, and build healthy mental habits.
        </p>
        <div className="placeholder-content">
          <p>😊 Mood tracking</p>
          <p>🧘 Meditation exercises</p>
          <p>📝 Journal prompts</p>
          <p>💤 Sleep insights</p>
        </div>
      </div>
    </div>
  );
}

export default MentalHealth;
