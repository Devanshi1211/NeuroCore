import { Link } from 'react-router-dom';
import Container from '../Container/Container';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-grid">
          {/* 1. Brand Section */}
          <div className="footer-brand">
            <Link to="/" className="footer-brand-link">
              <span className="footer-logo-mark" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="url(#ncFooterGrad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <defs>
                    <linearGradient id="ncFooterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#c084fc" />
                      <stop offset="100%" stopColor="#60a5fa" />
                    </linearGradient>
                  </defs>
                  <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              <span className="footer-title">NeuroCore</span>
            </Link>
            <p className="footer-tagline">
              AI-Powered Cognitive Assessment &amp; Brain Training Platform
            </p>
            <p className="footer-desc">
              Explore your thinking abilities, practise cognitive skills, and track your progress with interactive brain games, IQ assessments, and personalized AI-powered guidance.
            </p>
          </div>

          {/* 2. Quick Links */}
          <div className="footer-column">
            <h4 className="footer-heading">Quick Links</h4>
            <nav className="footer-nav" aria-label="Footer quick links">
              <Link to="/">Home</Link>
              <Link to="/about">About</Link>
              <Link to="/features">Core Features</Link>
              <Link to="/how-it-works">How It Works</Link>
              <Link to="/dashboard">Dashboard</Link>
            </nav>
          </div>

          {/* 3. Explore NeuroCore */}
          <div className="footer-column">
            <h4 className="footer-heading">Explore NeuroCore</h4>
            <nav className="footer-nav" aria-label="Explore NeuroCore features">
              <Link to="/iq-assessment">IQ Assessment</Link>
              <Link to="/brain-games">Brain Games</Link>
              <Link to="/profile">Brain Progress</Link>
              <Link to="/analysis">AI Brain Coach</Link>
            </nav>
          </div>
        </div>

        {/* 4. Bottom Footer Bar */}
        <div className="footer-bottom">
          <p className="footer-copyright">© 2026 NeuroCore. All Rights Reserved.</p>
          <p className="footer-built">Built with ❤️ for Smarter Cognitive Growth.</p>
        </div>
      </Container>
    </footer>
  );
}
