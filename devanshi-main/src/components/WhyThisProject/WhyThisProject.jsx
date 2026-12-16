import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';

export default function WhyThisProject() {
  return (
    <section className="about-section" style={{ padding: '6rem 0' }}>
      <Container>
        <SectionTitle 
          title="Why This Project?" 
          subtitle="Our motivation and vision."
        />
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.8 }}>
            We chose this topic because we are deeply fascinated by the intersection of the human brain and artificial intelligence. As students, building an AI Brain State Detection System challenges us to master data science, frontend visualization, and hardware integration—pushing the boundaries of what a college project can achieve and laying the foundation for future innovation in neurotechnology.
          </p>
        </div>
      </Container>
    </section>
  );
}
