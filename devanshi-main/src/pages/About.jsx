import PageHero from '../components/PageHero/PageHero';
import ProjectOverview from '../components/ProjectOverview/ProjectOverview';
import ProblemStatement from '../components/ProblemStatement/ProblemStatement';
import Objectives from '../components/Objectives/Objectives';
import Technology from '../components/Technology/Technology';
import WhyThisProject from '../components/WhyThisProject/WhyThisProject';

export default function About() {
  return (
    <div className="about-page">
      <PageHero 
        title="About the Project"
        subtitle="The story behind the AI Brain State Detection System."
        color="#a855f7"
      />

      <ProjectOverview />
      <ProblemStatement />
      <Objectives />
      <Technology />
      <WhyThisProject />
    </div>
  );
}
