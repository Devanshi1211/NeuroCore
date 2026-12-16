import './CombinationCard.css';

export default function CombinationCard({ waves, waveColors, title, description, icon }) {
  return (
    <div
      className="combination-card"
      style={{
        '--combo-color-1': waveColors[0],
        '--combo-color-2': waveColors[1],
      }}
    >
      {/* Gradient accent line */}
      <div className="combo-accent-line"></div>

      {/* Icon */}
      <div className="combo-icon-wrapper">
        <span className="combo-icon">{icon}</span>
      </div>

      {/* Wave Tags */}
      <div className="combo-wave-tags">
        <span className="combo-wave-tag" style={{ '--tag-color': waveColors[0] }}>
          {waves[0]}
        </span>
        <span className="combo-plus">+</span>
        <span className="combo-wave-tag" style={{ '--tag-color': waveColors[1] }}>
          {waves[1]}
        </span>
      </div>

      {/* Title */}
      <h3 className="combo-title">{title}</h3>

      {/* Description */}
      <p className="combo-description">{description}</p>

      {/* Decorative corner glow */}
      <div className="combo-corner-glow"></div>
    </div>
  );
}
