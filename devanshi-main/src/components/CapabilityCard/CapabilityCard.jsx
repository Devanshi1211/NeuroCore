import './CapabilityCard.css';

export default function CapabilityCard({ icon, title, description }) {
  return (
    <div className="capability-card">
      {/* Icon */}
      <div className="cap-icon-wrapper">
        <span className="cap-icon">{icon}</span>
      </div>

      {/* Content */}
      <div className="cap-content">
        <h3 className="cap-title">{title}</h3>
        <p className="cap-description">{description}</p>
      </div>

      {/* Status Badge */}
      <div className="cap-status-badge">
        <div className="cap-status-dot"></div>
        <span>AI Enabled</span>
      </div>
    </div>
  );
}
