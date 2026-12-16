import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';
import { featuresData } from '../../data/features';
import './FeaturesPreview.css';

function FeatureIcon({ id }) {
  const props = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'url(#ntFeatureGrad)',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (id) {
    case 1: // Brain Training Games
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <circle cx="17" cy="17" r="4" />
        </svg>
      );
    case 2: // IQ Assessment
      return (
        <svg {...props}>
          <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
          <path d="M9 12L11 14L15.5 9.5" />
        </svg>
      );
    case 3: // AI Brain Coach
      return (
        <svg {...props}>
          <path d="M12 3L14.2 8.8L20 11L14.2 13.2L12 19L9.8 13.2L4 11L9.8 8.8L12 3Z" />
          <circle cx="19" cy="5" r="1.5" />
        </svg>
      );
    case 4: // Progress Tracking
      return (
        <svg {...props}>
          <path d="M3 17L9 11L13 15L21 7" />
          <path d="M16 7H21V12" />
          <path d="M3 21H21" />
        </svg>
      );
    case 5: // Performance Dashboard
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M7 15V12" />
          <path d="M12 15V9" />
          <path d="M17 15V11" />
        </svg>
      );
    default: // Personalized Brain Challenges
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" />
        </svg>
      );
  }
}

export default function FeaturesPreview() {
  return (
    <section className="preview-section core-features-section">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="ntFeatureGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
      </svg>

      <Container>
        <SectionTitle
          title="Core Features"
          subtitle="Interactive brain training, estimated cognitive assessments, and AI-powered guidance in one simple platform."
        />

        <div className="core-features-grid">
          {featuresData.map((feature) => (
            <article
              key={feature.id}
              className={`core-feature-card ${feature.highlighted ? 'highlighted' : ''}`}
            >
              <div className="core-feature-top">
                <span className="core-feature-icon">
                  <FeatureIcon id={feature.id} />
                </span>
                {feature.badge && <span className="core-feature-badge">{feature.badge}</span>}
              </div>
              <h3 className="core-feature-title">{feature.title}</h3>
              <p className="core-feature-desc">{feature.description}</p>
            </article>
          ))}
        </div>

        <p className="core-features-note">
          NeuroCore assessments provide an estimated performance summary of thinking skills and are not an official or clinically validated IQ score.
        </p>
      </Container>
    </section>
  );
}
