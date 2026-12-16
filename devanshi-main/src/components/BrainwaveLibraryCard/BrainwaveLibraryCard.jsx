import './BrainwaveLibraryCard.css';

export default function BrainwaveLibraryCard({ name, emoji, frequency, accuracy, bestFor, description, color }) {
  return (
    <div className="bw-library-card" style={{ '--card-accent': color }}>
      {/* Accent glow line at top */}
      <div className="bw-card-accent-line"></div>

      {/* Header */}
      <div className="bw-card-header">
        <div className="bw-card-icon-wrapper">
          <span className="bw-card-icon">{emoji}</span>
        </div>
        <div className="bw-card-title-group">
          <h3 className="bw-card-name">{name} Waves</h3>
          <span className="bw-card-frequency">{frequency}</span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="bw-card-stats">
        <div className="bw-card-stat">
          <span className="bw-stat-label">Detection Accuracy</span>
          <div className="bw-stat-bar-track">
            <div
              className="bw-stat-bar-fill"
              style={{ width: `${accuracy}%` }}
            ></div>
          </div>
          <span className="bw-stat-value">{accuracy}%</span>
        </div>
      </div>

      {/* Best For Tag */}
      <div className="bw-card-best-for">
        <span className="bw-best-for-label">Best For</span>
        <span className="bw-best-for-value">{bestFor}</span>
      </div>

      {/* Description */}
      <p className="bw-card-description">{description}</p>

      {/* Action Button */}
      <button className="bw-card-button">
        <span>View Details</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
