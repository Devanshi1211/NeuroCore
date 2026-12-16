import { howItWorksFlow } from '../../data/howItWorks';
import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';
import './HowItWorksPreview.css';

function StepIcon({ id }) {
  const props = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'url(#hiwStepGrad)',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (id) {
    case 1: // Start Your IQ Assessment
      return (
        <svg {...props}>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6" />
          <path d="M9 16h4" />
        </svg>
      );
    case 2: // Discover Your Performance
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
          <path d="M8.5 11.5l1.7 1.7 3.6-3.7" />
        </svg>
      );
    case 3: // Train Your Brain
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <circle cx="17" cy="17" r="4" />
        </svg>
      );
    default: // Track Your Progress
      return (
        <svg {...props}>
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M16 7h5v5" />
          <path d="M3 21h18" />
        </svg>
      );
  }
}

export default function HowItWorksPreview() {
  return (
    <section className="preview-section hiw-preview-section">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="hiwStepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
      </svg>

      <Container>
        <SectionTitle
          title="How It Works"
          subtitle="Assess your thinking skills, play brain games, get AI guidance, and track your improvement step by step."
        />

        <div className="hiw-timeline-wrap">
          <div className="hiw-connector-line" aria-hidden="true" />
          <div className="hiw-steps-grid">
            {howItWorksFlow.map((item) => (
              <article key={item.id} className="hiw-step-card">
                <div className="hiw-step-head">
                  <span className="hiw-step-num">{item.step || `0${item.id}`}</span>
                  <span className="hiw-step-icon">
                    <StepIcon id={item.id} />
                  </span>
                </div>
                <h3 className="hiw-step-title">{item.title}</h3>
                <p className="hiw-step-desc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>

        <p className="hiw-journey-caption">
          Assess → Discover → Train → Improve
        </p>
      </Container>
    </section>
  );
}
