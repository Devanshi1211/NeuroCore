import { fullPipeline } from '../data/howItWorks';
import Container from '../components/Container/Container';
import SectionTitle from '../components/SectionTitle/SectionTitle';
import Footer from '../components/Footer/Footer';
import PageHero from '../components/PageHero/PageHero';
import headsetImg from '../assets/images/eeg_headset.png';
import './HowItWorks.css';

export default function HowItWorks() {
  return (
    <div className="how-it-works-page">
      <PageHero 
        title="How It Works"
        subtitle="Follow the data from raw electrical signals to actionable cognitive insights."
        color="#ec4899"
      />

      <section style={{ padding: '6rem 0', background: '#0a0a0a' }}>
        <Container>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <img 
              src={headsetImg} 
              alt="EEG Headset" 
              style={{ 
                maxWidth: '100%', 
                width: '700px',
                borderRadius: '20px', 
                boxShadow: '0 20px 50px rgba(236,72,153,0.15)',
                border: '1px solid rgba(255,255,255,0.05)' 
              }} 
            />
          </div>
          <SectionTitle 
            title="The Full Pipeline" 
            subtitle="Our end-to-end architecture."
          />
          <div className="flow-container">
            {fullPipeline.map((step, index) => (
              <div key={step.id} className="flow-step-wrapper">
                <div className="flow-step-card">
                  <div className="step-number">{step.id}</div>
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-desc">{step.description}</p>
                </div>
                {index < fullPipeline.length - 1 && (
                  <div className="flow-arrow">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="url(#gradient-full)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <defs>
                        <linearGradient id="gradient-full" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#ec4899" />
                          <stop offset="100%" stopColor="#a855f7" />
                        </linearGradient>
                      </defs>
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <polyline points="19 12 12 19 5 12"></polyline>
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
