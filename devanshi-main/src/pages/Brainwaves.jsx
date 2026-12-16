import { brainwavesData } from '../data/brainwaves';
import BrainwaveCard from '../components/BrainwaveCard/BrainwaveCard';
import Container from '../components/Container/Container';
import SectionTitle from '../components/SectionTitle/SectionTitle';
import Footer from '../components/Footer/Footer';
import PageHero from '../components/PageHero/PageHero';

export default function Brainwaves() {
  return (
    <div className="brainwaves-page">
      <PageHero 
        title="Brainwave Frequencies"
        subtitle="Explore the five distinct electrical frequency bands our AI uses to map your cognitive state."
        color="#22c55e"
      />

      <section style={{ padding: '6rem 0', background: '#0a0a0a' }}>
        <Container>
          <SectionTitle 
            title="The Spectrum" 
            subtitle="From deep sleep to peak focus."
          />
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', 
            gap: '2.5rem' 
          }}>
            {brainwavesData.map(wave => (
              <BrainwaveCard 
                key={wave.id} 
                name={wave.name} 
                frequency={wave.frequency}
                description={wave.description}
                color={wave.color}
                activities={wave.activities}
                detailed={true}
              />
            ))}
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
