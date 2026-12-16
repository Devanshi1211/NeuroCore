import { useState, useEffect, useCallback } from 'react';
import PageHero from '../components/PageHero/PageHero';
import Container from '../components/Container/Container';
import Footer from '../components/Footer/Footer';
import GameShell from '../components/games/GameShell';
import GameCardIllustration from '../components/games/GameCardIllustration';
import MemoryMatrixGame from '../components/games/MemoryMatrixGame';
import StroopTestGame from '../components/games/StroopTestGame';
import ReactionSpeedGame from '../components/games/ReactionSpeedGame';
import PatternDetectiveGame from '../components/games/PatternDetectiveGame';
import WorkingMemoryGame from '../components/games/WorkingMemoryGame';
import SpatialRotationGame from '../components/games/SpatialRotationGame';
import NumberChallengeGame from '../components/games/NumberChallengeGame';
import LogicMazeGame from '../components/games/LogicMazeGame';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getStoredToken } from '../services/api';
import {
  GAME_CATALOG,
  GAME_CATEGORIES,
  getLocalSessions,
  recordGameSession,
} from '../services/cognitiveService';
import { fetchProgressSummary } from '../services/gamificationService';
import '../components/games/games.css';

const GAME_COMPONENTS = {
  'memory-matrix': MemoryMatrixGame,
  'stroop-test': StroopTestGame,
  'reaction-speed': ReactionSpeedGame,
  'pattern-detective': PatternDetectiveGame,
  'working-memory': WorkingMemoryGame,
  'spatial-rotation': SpatialRotationGame,
  'number-challenge': NumberChallengeGame,
  'logic-maze': LogicMazeGame,
};

export default function BrainGames() {
  const { user, backendOnline, updateProfile } = useAuth();
  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('Easy');
  const [history, setHistory] = useState([]);
  const [progress, setProgress] = useState(null);

  const isAuthenticated = !user.is_local_only && Boolean(getStoredToken());

  const loadHistory = useCallback(async () => {
    let sessionsList = [];
    if (isAuthenticated && backendOnline) {
      try {
        const res = await apiRequest('/api/games/sessions');
        sessionsList = res.sessions || [];
        setHistory(sessionsList);
      } catch {
        sessionsList = getLocalSessions();
        setHistory(sessionsList);
      }
    } else {
      sessionsList = getLocalSessions();
      setHistory(sessionsList);
    }
    const prog = await fetchProgressSummary({
      isAuthenticated,
      backendOnline,
      localSessions: sessionsList,
    });
    setProgress(prog);
  }, [isAuthenticated, backendOnline]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleComplete = async (payload) => {
    const res = await recordGameSession(payload, { isAuthenticated, backendOnline });
    await loadHistory();
    return res;
  };

  const ActiveGameComponent = selectedGame ? GAME_COMPONENTS[selectedGame.slug] : null;
  const visibleGames =
    selectedCategory === 'All'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((g) => g.category === selectedCategory);

  return (
    <div className="games-page">
      <PageHero
        title="Brain Games"
        subtitle="Play simple games to practise memory, logic, attention, and problem-solving."
        color="#a855f7"
      />

      <section className="games-content-section">
        <Container>
          {!user.consent_given && (
            <div className="report-card-glow active" style={{ marginBottom: '2rem' }}>
              <div className="rep-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div>
                  <span className="rep-system-badge">Save Permission</span>
                  <p style={{ color: '#cbd5e1', marginTop: '0.6rem', fontSize: '0.92rem' }}>
                    Please allow NeuroTrace to save your game scores, XP, and daily practice streak.
                  </p>
                </div>
                <button
                  type="button"
                  className="cta-button"
                  onClick={() => updateProfile({ consent_given: true })}
                >
                  Allow Saving
                </button>
              </div>
            </div>
          )}

          {selectedGame && ActiveGameComponent ? (
            <GameShell
              game={selectedGame}
              difficulty={difficulty}
              onDifficultyChange={setDifficulty}
              onBack={() => setSelectedGame(null)}
              onComplete={handleComplete}
            >
              {(gameProps) => <ActiveGameComponent {...gameProps} />}
            </GameShell>
          ) : (
            <>
              {/* Today's Challenges + Quick XP Level Bar */}
              {progress && (
                <div className="report-card-glow active" style={{ marginBottom: '2rem' }}>
                  <div className="rep-card">
                    <div className="rep-card-header">
                      <span className="rep-card-label">Today's Challenges</span>
                      <span className="rep-system-badge">
                        Level {progress.level}: {progress.level_title} • {progress.total_xp} XP
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                      {(progress.daily_challenges || []).map((ch) => (
                        <div
                          key={ch.key}
                          className="summary-field"
                          style={{
                            padding: '1rem',
                            borderColor: ch.completed ? 'rgba(34,197,94,0.35)' : undefined,
                            background: ch.completed ? 'rgba(34,197,94,0.08)' : undefined,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: ch.completed ? '#22c55e' : '#c084fc' }}>
                              {ch.completed ? 'Completed' : `+${ch.xp_reward} XP`}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Today</span>
                          </div>
                          <span style={{ color: '#f1f5f9', fontSize: '0.92rem', fontWeight: 600 }}>{ch.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 5 Simple Game Categories */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
                <div className="difficulty-pills" style={{ flexWrap: 'wrap' }}>
                  {GAME_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`diff-pill ${selectedCategory === cat ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="difficulty-pills">
                  {['Easy', 'Medium', 'Hard'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`diff-pill ${difficulty === lvl ? 'active' : ''}`}
                      onClick={() => setDifficulty(lvl)}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="games-grid">
                {visibleGames.map((game) => {
                  const gameSessions = history.filter((h) => h.game_slug === game.slug);
                  const latestScore =
                    gameSessions.length > 0 ? Math.round(Number(gameSessions[0].score || 0)) : null;

                  return (
                    <div key={game.slug} className="report-card-glow active">
                      <div className="rep-card game-card-inner">
                        <div>
                          <GameCardIllustration slug={game.slug} />
                          <span className="game-domain-badge">{game.category}</span>
                          <h3 className="game-card-title">{game.name}</h3>
                          <p className="game-card-desc" style={{ marginTop: '0.6rem' }}>
                            {game.description}
                          </p>
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#64748b', marginBottom: '1rem' }}>
                            <span>Level: {difficulty}</span>
                            <span>Last Score: {latestScore !== null ? `${latestScore}/100` : 'Not played'}</span>
                          </div>
                          <button
                            type="button"
                            className="cta-button"
                            style={{ width: '100%' }}
                            onClick={() => setSelectedGame(game)}
                          >
                            Play
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="report-card-glow active" style={{ marginTop: '2.5rem' }}>
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Recent Games</span>
                    <span className="rep-system-badge">{history.length} Played</span>
                  </div>

                  {history.length === 0 ? (
                    <p style={{ color: '#94a3b8' }}>
                      No games played yet. Pick any game above to begin.
                    </p>
                  ) : (
                    <div className="history-table-wrap">
                      <table className="neuro-table">
                        <thead>
                          <tr>
                            <th>Game</th>
                            <th>Difficulty</th>
                            <th>Score</th>
                            <th>Accuracy</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.slice(0, 8).map((s) => (
                            <tr key={s.id}>
                              <td>{GAME_CATALOG.find((g) => g.slug === s.game_slug)?.name || s.game_slug}</td>
                              <td>{s.difficulty}</td>
                              <td className="text-green">{Math.round(s.score)}/100</td>
                              <td>{s.accuracy}%</td>
                              <td>{new Date(s.played_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </Container>
      </section>

      <Footer />
    </div>
  );
}
