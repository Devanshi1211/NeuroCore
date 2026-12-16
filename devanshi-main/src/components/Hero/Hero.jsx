import heroVideo from '../../assets/videos/hero example3.mp4';
import Button from '../Button/Button';
import './Hero.css';

export default function Hero() {
  const scrollToNext = () => {
    window.scrollBy({ top: window.innerHeight, behavior: 'smooth' });
  };

  return (
    <section className="hero-section">
      <div className="hero-video-wrapper">
        <video 
          className="hero-video" 
          autoPlay 
          loop 
          muted 
          playsInline
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay"></div>
      </div>
      
      <div className="hero-content">
        <div className="hero-badge">
          <span className="badge-dot"></span>
          AI-Powered EEG Analysis
        </div>
        <h1 className="hero-title">Decode Your <br/><span className="highlight">Brain State</span></h1>
        <p className="hero-subtitle">
          Experience the future of cognitive neuroscience. Our advanced machine learning models process your raw brainwaves in real-time, instantly predicting and visualizing your mental state.
        </p>
        <div className="hero-actions">
          <Button to="/analysis" variant="primary">
            Start Analysis
          </Button>
          <Button to="/about" variant="secondary">
            Learn More
          </Button>
        </div>
      </div>

      <div className="scroll-indicator" onClick={scrollToNext}>
        <span className="scroll-text">Scroll to explore</span>
        <div className="scroll-mouse">
          <div className="scroll-wheel"></div>
        </div>
      </div>
    </section>
  );
}
