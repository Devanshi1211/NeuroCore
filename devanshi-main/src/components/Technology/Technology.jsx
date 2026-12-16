import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';

export default function Technology() {
  const techStack = [
    { name: 'React', type: 'Frontend' },
    { name: 'Python', type: 'ML Backend' },
    { name: 'TensorFlow', type: 'AI Models' },
    { name: 'Vite', type: 'Build Tool' }
  ];

  return (
    <section className="about-section" style={{ padding: '6rem 0', background: '#050505' }}>
      <Container>
        <SectionTitle 
          title="Technology Stack" 
          subtitle="The tools powering our system."
        />
        <div style={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          justifyContent: 'center', 
          gap: '1.5rem',
          maxWidth: '800px',
          margin: '0 auto'
        }}>
          {techStack.map(tech => (
            <div key={tech.name} style={{
              padding: '1rem 2rem',
              background: 'rgba(168, 85, 247, 0.1)',
              border: '1px solid rgba(168, 85, 247, 0.2)',
              borderRadius: '50px',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <span style={{ color: '#fff', fontWeight: 'bold' }}>{tech.name}</span>
              <span style={{ color: '#a855f7', fontSize: '0.9rem' }}>{tech.type}</span>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
