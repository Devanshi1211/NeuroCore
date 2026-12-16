import './PageHero.css';

export default function PageHero({ title, subtitle, color = '#a855f7', showLiveIndicator = false }) {
  return (
    <section className="page-hero" style={{ '--theme-color': color }}>
      <div className="hero-background">
        <div className="hero-glow"></div>
        <div className="hero-grid"></div>
      </div>
      
      <div className="page-hero-content">
        <h1 className="page-hero-title">
          {title}
        </h1>
        {subtitle && (
          <p className="page-hero-subtitle">
            {subtitle}
          </p>
        )}
        
        {showLiveIndicator && (
          <div className="live-status-badge">
            <div className="live-indicator-dot"></div>
            <span>RECEIVING SIGNAL</span>
          </div>
        )}
      </div>
    </section>
  );
}
