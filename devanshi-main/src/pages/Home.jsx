import Hero from '../components/Hero/Hero';
import AboutPreview from '../components/AboutPreview/AboutPreview';
import FeaturesPreview from '../components/FeaturesPreview/FeaturesPreview';
import HowItWorksPreview from '../components/HowItWorksPreview/HowItWorksPreview';
import Footer from '../components/Footer/Footer';

export default function Home() {
  return (
    <div className="home-container">
      <Hero />
      <AboutPreview />
      <FeaturesPreview />
      <HowItWorksPreview />
      <Footer />
    </div>
  );
}
