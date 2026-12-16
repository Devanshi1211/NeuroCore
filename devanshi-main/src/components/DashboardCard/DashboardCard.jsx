import './DashboardCard.css';

export default function DashboardCard({ title, children, className = '' }) {
  return (
    <div className={`global-dash-card ${className}`}>
      {title && <h3 className="global-dash-title">{title}</h3>}
      <div className="global-dash-content">
        {children}
      </div>
    </div>
  );
}
