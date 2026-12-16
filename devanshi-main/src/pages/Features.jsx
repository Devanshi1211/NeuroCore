import Container from '../components/Container/Container';
import SectionTitle from '../components/SectionTitle/SectionTitle';
import FeatureCard from '../components/FeatureCard/FeatureCard';
import Footer from '../components/Footer/Footer';
import PageHero from '../components/PageHero/PageHero';
import { categorizedFeatures } from '../data/features';
import dataVizImg from '../assets/images/data_viz.png';

export default function Features() {
  const renderFeatureSection = (title, subtitle, features, isDark) => (
    <section className="feature-category-section" style={{ padding: '6rem 0', background: isDark ? '#050505' : 'transparent' }}>
      <Container>
        <SectionTitle title={title} subtitle={subtitle} />
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
          gap: '2rem' 
        }}>
          {features.map(feature => (
            <FeatureCard 
              key={feature.id}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </Container>
    </section>
  );

  return (
    <div className="features-page">
      <PageHero 
        title="System Features"
        subtitle="Discover the powerful capabilities of our AI Brain State Detection pipeline."
        color="#3b82f6"
      />

      {renderFeatureSection("AI Features", "The intelligence driving our predictions.", categorizedFeatures.ai, false)}
      
      <section style={{ padding: '2rem 0' }}>
        <Container>
           <img 
              src={dataVizImg} 
              alt="Data Visualization" 
              style={{ 
                width: '100%', 
                height: '400px',
                objectFit: 'cover',
                borderRadius: '20px', 
                boxShadow: '0 20px 50px rgba(59,130,246,0.15)',
                border: '1px solid rgba(255,255,255,0.05)' 
              }} 
            />
        </Container>
      </section>

      {renderFeatureSection("EEG Features", "Precision data capture and signal processing.", categorizedFeatures.eeg, true)}
      {renderFeatureSection("Dashboard Features", "Intuitive interfaces for complex data.", categorizedFeatures.dashboard, false)}
      {renderFeatureSection("Future Features", "Where we are heading next.", categorizedFeatures.future, true)}
      
      <Footer />
    </div>
  );
}
