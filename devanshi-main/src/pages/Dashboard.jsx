import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer/Footer';
import Container from '../components/Container/Container';
import PageHero from '../components/PageHero/PageHero';
import ProgressGraphCard from '../components/dashboard/ProgressGraphCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getStoredToken } from '../services/api';
import {
  fetchAnalysisSummary,
  getLocalSessions,
  GAME_CATALOG,
  computeDashboardThinkingSkills,
} from '../services/cognitiveService';
import { fetchCognitiveAssessmentHistory } from '../services/cognitiveAssessmentEngine';
import './Dashboard.css';

function averageAvailable(values) {
  const valid = values.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  return Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1));
}

function formatGameTitle(slug) {
  const found = GAME_CATALOG.find((g) => g.slug === slug);
  if (found) return found.name;
  return String(slug || '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getSkillLabel(score) {
  if (score === null || score === undefined) return '';
  if (score < 40) return 'Needs More Practice';
  if (score < 60) return 'Developing';
  if (score < 80) return 'Good';
  return 'Strong';
}

export default function Dashboard() {
  const { user, backendOnline } = useAuth();
  const [isLoaded, setIsLoaded] = useState(false);
  const [gamesCompleted, setGamesCompleted] = useState(0);
  const [recentGames, setRecentGames] = useState([]);
  const [allGames, setAllGames] = useState([]);
  const [gameDomains, setGameDomains] = useState({});
  const [assessments, setAssessments] = useState([]);
  const [officialIQ, setOfficialIQ] = useState(null);

  const isAuthenticated = !user.is_local_only && Boolean(getStoredToken());

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const sortGamesDesc = (list) =>
      [...(list || [])].sort(
        (a, b) => new Date(b.played_at) - new Date(a.played_at) || (Number(b.id) || 0) - (Number(a.id) || 0)
      );
    const sortAssessDesc = (list) =>
      [...(list || [])].sort(
        (a, b) => new Date(b.completed_at) - new Date(a.completed_at) || (Number(b.id) || 0) - (Number(a.id) || 0)
      );

    const loadRealData = async () => {
      try {
        if (isAuthenticated && backendOnline) {
          const [dash, hist, sessRes] = await Promise.all([
            apiRequest('/api/dashboard/summary'),
            fetchCognitiveAssessmentHistory({ isAuthenticated, backendOnline }),
            apiRequest('/api/games/sessions'),
          ]);
          const sortedGames = sortGamesDesc(sessRes.sessions || dash.recent_game_results || []);
          const sortedAssess = sortAssessDesc(hist || []);
          setGamesCompleted(dash.total_games_completed || sortedGames.length);
          setRecentGames(sortedGames.slice(0, 3));
          setAllGames(sortedGames);
          setGameDomains(dash.domains || {});
          setOfficialIQ(dash.iq_status?.latest_result || null);
          setAssessments(sortedAssess);
          return;
        }
      } catch {
        // fallback to local real records below
      }

      const [localSummary, localHist] = await Promise.all([
        fetchAnalysisSummary({ isAuthenticated: false, backendOnline: false }),
        fetchCognitiveAssessmentHistory({ isAuthenticated: false, backendOnline: false }),
      ]);
      const sortedLocalGames = sortGamesDesc(getLocalSessions());
      const sortedLocalAssess = sortAssessDesc(localHist || []);
      setGamesCompleted(localSummary.total_games_completed || sortedLocalGames.length);
      setRecentGames(sortedLocalGames.slice(0, 3));
      setAllGames(sortedLocalGames);
      setGameDomains(localSummary.domains || {});
      setOfficialIQ(null);
      setAssessments(sortedLocalAssess);
    };

    loadRealData();
  }, [isAuthenticated, backendOnline]);

  const latestAssessment = assessments[0] || null;

  // 4 simple Thinking Skills categories computed with the shared scoring helper
  const thinkingSkills = computeDashboardThinkingSkills({
    assessments,
    games: allGames,
    precomputedGameDomains: Object.keys(gameDomains).length > 0 ? gameDomains : null,
  });

  // Overall performance from latest assessment, or average of measured game skills if only games played
  const measuredSkillScores = thinkingSkills.map((s) => s.score).filter((v) => v !== null);
  const overallPerformance =
    latestAssessment?.summary?.cognitive_performance_score ??
    (measuredSkillScores.length > 0 ? averageAvailable(measuredSkillScores) : null);

  const lastAssessmentDate = latestAssessment?.completed_at
    ? new Date(latestAssessment.completed_at).toLocaleDateString()
    : 'Not taken yet';

  // 2-3 short, plain-English suggestions based strictly on real results
  const buildSuggestions = () => {
    const tested = thinkingSkills.filter((s) => s.score !== null);
    const untested = thinkingSkills.filter((s) => s.score === null);

    if (tested.length === 0 && gamesCompleted === 0) {
      return [
        'Start a short assessment to see your thinking skills.',
        'Play a memory or logic game to get your first score.',
      ];
    }

    const suggestions = [...tested]
      .sort((a, b) => a.score - b.score)
      .slice(0, 2)
      .map((s) => s.suggestion);

    if (untested.length > 0 && suggestions.length < 3) {
      suggestions.push(`Try a ${untested[0].label.toLowerCase()} activity to complete your profile.`);
    }

    return suggestions.slice(0, 3);
  };

  const suggestions = buildSuggestions();

  const handlePrint = () => window.print();

  const handleShare = () => {
    const text =
      overallPerformance !== null
        ? `My NeuroTrace AI Performance Score: ${overallPerformance}/100`
        : 'NeuroTrace AI – Your Brain Performance';
    if (navigator.share) {
      navigator.share({ title: 'NeuroTrace AI – Your Brain Performance', text, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      alert(`Link copied: ${window.location.href}`);
    }
  };

  return (
    <div className="report-page">
      <PageHero
        title="Your Brain Performance"
        subtitle="A simple look at your latest results."
        color="#a855f7"
      />

      <section className="report-content-section">
        <Container>
          <div className="minimal-dashboard-stack">

            {/* 1. YOUR OVERVIEW */}
            <div className={`report-card-glow ${isLoaded ? 'active' : ''}`}>
              <div className="rep-card">
                <div className="rep-card-header">
                  <span className="rep-card-label">Your Overview</span>
                  <span className="rep-system-badge">{backendOnline ? 'Connected' : 'Local Mode'}</span>
                </div>

                <div className="summary-fields-grid">
                  <div className="summary-field">
                    <span className="field-lbl">Your Performance</span>
                    <span className="field-val highlight-state-text">
                      {overallPerformance !== null ? `${overallPerformance}/100` : 'Not tested yet'}
                    </span>
                  </div>
                  <div className="summary-field">
                    <span className="field-lbl">Games Completed</span>
                    <span className="field-val text-green">{gamesCompleted}</span>
                  </div>
                  <div className="summary-field">
                    <span className="field-lbl">Last Assessment Date</span>
                    <span className="field-val" style={{ fontSize: '1.05rem' }}>{lastAssessmentDate}</span>
                  </div>
                  {officialIQ && (
                    <div className="summary-field">
                      <span className="field-lbl">Official IQ Score</span>
                      <span className="field-val text-blue">{officialIQ.iq_score}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. YOUR THINKING SKILLS */}
            <div className={`report-card-glow ${isLoaded ? 'active' : ''}`}>
              <div className="rep-card">
                <div className="rep-card-header">
                  <span className="rep-card-label">Your Thinking Skills</span>
                </div>

                <div className="minimal-skills-grid">
                  {thinkingSkills.map((skill) => {
                    const label = getSkillLabel(skill.score);
                    return (
                      <div className="region-bar-row" key={skill.label}>
                        <div className="region-bar-lbls">
                          <span className="region-name" style={{ color: '#f1f5f9', fontSize: '0.95rem' }}>{skill.label}</span>
                          <span className="region-val" style={{ fontSize: '0.9rem' }}>
                            {skill.score !== null ? `${skill.score}/100 • ${label}` : 'Not tested'}
                          </span>
                        </div>
                        <div className="region-track minimal-track">
                          <div
                            className="region-fill minimal-fill"
                            style={{ width: `${skill.score !== null ? skill.score : 0}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. YOUR PROGRESS (Below Your Thinking Skills, above Recent Results) */}
            <ProgressGraphCard
              assessments={assessments}
              games={allGames}
              precomputedAllTimeGameDomains={Object.keys(gameDomains).length > 0 ? gameDomains : null}
              isLoaded={isLoaded}
            />

            {/* 4 & 5. RECENT RESULTS & SUGGESTIONS FOR YOU */}
            <div className="minimal-two-col">
              <div className={`report-card-glow ${isLoaded ? 'active' : ''}`}>
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Recent Results</span>
                  </div>

                  {recentGames.length === 0 ? (
                    <p style={{ color: '#94a3b8', fontSize: '0.92rem' }}>
                      No games played yet.{' '}
                      <Link to="/brain-games" style={{ color: '#c084fc', textDecoration: 'none' }}>
                        Play a game
                      </Link>
                      .
                    </p>
                  ) : (
                    <div className="neurotransmitters-list">
                      {recentGames.map((g) => (
                        <div className="nt-item" key={g.id}>
                          <span className="nt-name">{formatGameTitle(g.game_slug)}</span>
                          <span
                            className="nt-status-badge"
                            style={{ color: '#22c55e', background: 'rgba(34,197,94,0.1)', borderColor: 'rgba(34,197,94,0.25)' }}
                          >
                            {Math.round(g.score)}/100
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={`report-card-glow ${isLoaded ? 'active' : ''}`}>
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Suggestions for You</span>
                  </div>

                  <ul className="sidebar-recs-list">
                    {suggestions.map((text, idx) => (
                      <li className="sidebar-rec-item" key={idx}>
                        <span className="rec-bullet-dot"></span>
                        <p className="rec-text" style={{ color: '#cbd5e1', fontSize: '0.95rem', lineHeight: 1.5 }}>
                          {text}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

          </div>

          {/* BOTTOM ACTIONS */}
          <div className={`report-actions-panel ${isLoaded ? 'active' : ''}`}>
            <button type="button" className="act-btn btn-glass-purple" onClick={handlePrint}>
              <span>Download Report</span>
            </button>
            <button type="button" className="act-btn btn-glass-blue" onClick={handleShare}>
              <span>Share Report</span>
            </button>
            <Link to="/iq-assessment" className="act-btn btn-solid-purple">
              <span>New Assessment</span>
            </Link>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
