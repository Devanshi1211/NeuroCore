import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Home from '../pages/Home';
import About from '../pages/About';
import Features from '../pages/Features';
import HowItWorks from '../pages/HowItWorks';
import Brainwaves from '../pages/Brainwaves';
import Dashboard from '../pages/Dashboard';
import Team from '../pages/Team';
import Analysis from '../pages/Analysis';
import IQAssessment from '../pages/IQAssessment';
import BrainGames from '../pages/BrainGames';
import Profile from '../pages/Profile';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="features" element={<Features />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="brainwaves" element={<Brainwaves />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="iq-assessment" element={<IQAssessment />} />
        <Route path="brain-games" element={<BrainGames />} />
        <Route path="team" element={<Team />} />
        <Route path="analysis" element={<Analysis />} />
        <Route path="ml" element={<Navigate to="/analysis" replace />} />
        <Route path="ml-insights" element={<Navigate to="/analysis" replace />} />
        <Route path="ml-deep-learning" element={<Navigate to="/analysis" replace />} />
        <Route path="profile" element={<Profile />} />
      </Route>
    </Routes>
  );
}
