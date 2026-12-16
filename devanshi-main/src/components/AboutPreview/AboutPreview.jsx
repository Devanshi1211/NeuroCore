import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';
import Button from '../Button/Button';
import brainImg from '../../assets/images/about_brain_3d.jpg';

export default function AboutPreview() {
  return (
    <section className="preview-section" style={{ padding: '6rem 0', background: '#0a0a0a' }}>
      <Container>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4rem' }}>
          
          <div style={{ flex: '1 1 400px' }}>
            <SectionTitle 
              title="About Our Project" 
              subtitle="Understanding Your Brain, Improving Your Skills"
              alignment="left"
            />
            <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '1.1rem' }}>
              NeuroCore is an AI-powered platform that helps people understand and improve their thinking skills through fun brain games and simple assessments.
            </p>
            <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '1.1rem' }}>
              It focuses on important skills like memory, attention, logical thinking, pattern recognition, and problem-solving. Users can play interactive games, take cognitive assessments, track their progress, and discover their strengths and areas for improvement.
            </p>
            <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '2.5rem' }}>
              With AI-powered guidance and personalized suggestions, NeuroCore makes learning about your cognitive skills simple, engaging, and enjoyable.
            </p>
            <Button to="/about" variant="primary">Read More</Button>
          </div>

          <div style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center' }}>
            <img 
              src={brainImg} 
              alt="AI Brain Scan" 
              style={{ 
                maxWidth: '100%', 
                borderRadius: '20px', 
                boxShadow: '0 20px 50px rgba(168,85,247,0.2)',
                border: '1px solid rgba(255,255,255,0.05)' 
              }} 
            />
          </div>

        </div>
      </Container>
    </section>
  );
}
