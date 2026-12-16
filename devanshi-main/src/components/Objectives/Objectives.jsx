import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';

export default function Objectives() {
  const objectivesList = [
    { id: 1, title: 'Real-time Processing', desc: 'Process streaming EEG data with zero latency.' },
    { id: 2, title: 'High Accuracy', desc: 'Train ML models to achieve >90% prediction accuracy.' },
    { id: 3, title: 'Accessibility', desc: 'Provide an intuitive dashboard anyone can understand.' }
  ];

  return (
    <section className="about-section" style={{ padding: '6rem 0' }}>
      <Container>
        <SectionTitle 
          title="Core Objectives" 
          subtitle="What we aim to achieve."
        />
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '2rem',
          maxWidth: '1000px',
          margin: '0 auto'
        }}>
          {objectivesList.map(obj => (
            <div key={obj.id} style={{ 
              background: 'rgba(255,255,255,0.02)', 
              padding: '2rem', 
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.05)',
              textAlign: 'center'
            }}>
              <h3 style={{ color: '#fff', marginBottom: '1rem', fontSize: '1.2rem' }}>{obj.title}</h3>
              <p style={{ color: '#a1a1aa', lineHeight: 1.6 }}>{obj.desc}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
