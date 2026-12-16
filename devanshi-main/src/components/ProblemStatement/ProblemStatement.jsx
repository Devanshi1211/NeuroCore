import Container from '../Container/Container';
import SectionTitle from '../SectionTitle/SectionTitle';

export default function ProblemStatement() {
  return (
    <section className="about-section" style={{ padding: '6rem 0', background: '#050505' }}>
      <Container>
        <SectionTitle 
          title="Problem Statement" 
          subtitle="Why we are building this."
        />
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ color: '#a1a1aa', fontSize: '1.1rem', lineHeight: 1.8 }}>
            Mental health and cognitive performance are often difficult to quantify. Traditional methods rely on subjective surveys or expensive, slow medical analysis. There is a pressing need for a non-invasive, accessible, and instantaneous method to interpret brain activity, making cognitive insights available for everyday applications in wellness, productivity, and healthcare.
          </p>
        </div>
      </Container>
    </section>
  );
}
