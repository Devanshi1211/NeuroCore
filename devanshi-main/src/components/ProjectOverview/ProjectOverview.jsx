import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';
import brainImg from '../../assets/images/ai_brain.png';

export default function ProjectOverview() {
  return (
    <section className="about-section" style={{ padding: '6rem 0' }}>
      <Container>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4rem' }}>
          <div style={{ flex: '1 1 400px' }}>
            <SectionTitle 
              title="Project Overview" 
              subtitle="Decoding the mind with artificial intelligence."
              alignment="left"
            />
            <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.8 }}>
              The AI Brain State Detection System is an innovative college project that bridges the gap between cognitive neuroscience and modern machine learning. By analyzing raw electroencephalogram (EEG) data in real-time, our system aims to translate complex electrical brain signals into understandable insights about human cognitive states—such as focus, relaxation, stress, and alertness.
            </p>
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
