import { teamData } from '../data/team';
import TeamCard from '../components/TeamCard/TeamCard';
import Container from '../components/Container/Container';
import SectionTitle from '../components/SectionTitle/SectionTitle';
import Footer from '../components/Footer/Footer';
import PageHero from '../components/PageHero/PageHero';

export default function Team() {
  return (
    <div className="team-page">
      <PageHero 
        title="Meet the Team"
        subtitle="The brilliant minds engineering the future of cognitive neuroscience and artificial intelligence."
        color="#ec4899"
      />

      <section style={{ padding: '6rem 0', background: '#0a0a0a' }}>
        <Container>
          <SectionTitle 
            title="Our Creators" 
            subtitle="Bridging the gap between software engineering and the human brain."
          />
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr', 
            maxWidth: '600px',
            margin: '0 auto',
            gap: '2.5rem' 
          }}>
            {teamData.map(member => (
              <TeamCard 
                key={member.id} 
                name={member.name} 
                role={member.role}
                photo={member.photo}
                description={member.description}
              />
            ))}
          </div>
        </Container>
      </section>
      
      <Footer />
    </div>
  );
}
