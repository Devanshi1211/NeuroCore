import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Container from '../Container/Container';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, getStoredToken } from '../../services/api';
import { fetchAnalysisSummary, getLocalSessions, GAME_CATALOG } from '../../services/cognitiveService';
import { fetchCognitiveAssessmentHistory } from '../../services/cognitiveAssessmentEngine';
import { fetchProgressSummary, LEVEL_THRESHOLDS } from '../../services/gamificationService';
import '../games/games.css';

export function BrainProgressView({ progress }) {
  if (!progress) return null;
  const skills = progress.skill_progress || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <div>
              <span className="rep-card-label">Your Brain Progress</span>
              <p style={{ color: '#94a3b8', fontSize: '0.88rem', marginTop: '0.25rem' }}>
                See how your practice is going.
              </p>
            </div>
            <span className="rep-system-badge">
              Level {progress.level}: {progress.level_title}
            </span>
          </div>

          <div className="summary-fields-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="summary-field">
              <span className="field-lbl">Practice Points</span>
              <span className="field-val highlight-state-text">{progress.total_xp} XP</span>
            </div>
            <div className="summary-field">
              <span className="field-lbl">Games Played</span>
              <span className="field-val text-green">{progress.games_played} Games</span>
            </div>
            <div className="summary-field">
              <span className="field-lbl">Practice Streak</span>
              <span className="field-val text-blue">
                {progress.streak_days} {progress.streak_days === 1 ? 'Day' : 'Days'}
              </span>
            </div>
          </div>

          {/* XP & Level Progress Bar */}
          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 14,
              padding: '1rem 1.25rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.88rem' }}>
              <span style={{ color: '#f1f5f9', fontWeight: 600 }}>
                Level {progress.level}: {progress.level_title}
              </span>
              <span style={{ color: '#94a3b8' }}>
                {progress.xp_for_next_level > 0
                  ? `${progress.xp_for_next_level} XP to next level`
                  : 'Top level reached'}
              </span>
            </div>
            <div className="wave-bar-track">
              <div
                className="wave-bar-fill"
                style={{
                  width: `${progress.xp_progress_pct}%`,
                  background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                }}
              ></div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.85rem' }}>
              {LEVEL_THRESHOLDS.map((lvl) => (
                <span
                  key={lvl.level}
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: 8,
                    background: progress.level === lvl.level ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.03)',
                    border: progress.level === lvl.level ? '1px solid #a855f7' : '1px solid rgba(255,255,255,0.06)',
                    color: progress.level === lvl.level ? '#f3e8ff' : '#94a3b8',
                  }}
                >
                  L{lvl.level} {lvl.title} ({lvl.min_xp}+ XP)
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Your Skill Progress */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Your Skill Progress</span>
            <Link to="/brain-games" style={{ color: '#c084fc', fontSize: '0.85rem', textDecoration: 'none' }}>
              Play Brain Games →
            </Link>
          </div>
          <p style={{ color: '#64748b', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
            These percentages come from your completed games. They show game performance, not IQ scores.
          </p>

          <div className="regions-grid-two-col">
            {['Memory', 'Logical Thinking', 'Pattern Recognition', 'Problem Solving'].map((skill) => {
              const info = skills[skill] || { score: null, sessions_count: 0 };
              return (
                <div className="region-bar-row" key={skill}>
                  <div className="region-bar-lbls">
                    <span className="region-name" style={{ color: '#f1f5f9' }}>{skill}</span>
                    <span className="region-val">
                      {info.score !== null ? `${Math.round(info.score)}%` : 'Not played yet'}
                    </span>
                  </div>
                  <div className="region-track">
                    <div
                      className="region-fill"
                      style={{
                        width: `${info.score !== null ? info.score : 0}%`,
                        background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AchievementsAndChallengesView({ progress }) {
  if (!progress) return null;
  const achievements = progress.achievements || [];
  const challenges = progress.daily_challenges || [];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Today's Challenges */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Today's Challenges</span>
            <span className="rep-system-badge">Daily XP</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            {challenges.map((ch) => (
              <div
                key={ch.key}
                className="summary-field"
                style={{
                  borderColor: ch.completed ? 'rgba(34,197,94,0.35)' : undefined,
                  background: ch.completed ? 'rgba(34,197,94,0.08)' : undefined,
                }}
              >
                <span className="field-lbl" style={{ color: ch.completed ? '#22c55e' : '#c084fc' }}>
                  {ch.completed ? 'Completed' : `+${ch.xp_reward} XP`}
                </span>
                <span className="field-val" style={{ fontSize: '0.95rem' }}>{ch.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Achievements & Badges */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Achievements and Badges</span>
            <span className="rep-system-badge">{unlockedCount} / {achievements.length} Unlocked</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            {achievements.map((badge) => (
              <div
                key={badge.badge_key}
                className="summary-field"
                style={{
                  borderColor: badge.unlocked ? 'rgba(168,85,247,0.45)' : undefined,
                  background: badge.unlocked ? 'rgba(168,85,247,0.1)' : undefined,
                  opacity: badge.unlocked ? 1 : 0.72,
                }}
              >
                <span className="field-lbl" style={{ color: badge.unlocked ? '#22c55e' : '#64748b' }}>
                  {badge.unlocked ? 'Unlocked' : 'Locked'}
                </span>
                <span className="field-val" style={{ fontSize: '1.05rem' }}>{badge.title}</span>
                <span style={{ color: '#94a3b8', fontSize: '0.84rem' }}>{badge.description}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PreviousResultsAndReportsView({ summary, assessments, onSaveReport, saveMsg }) {
  const [showOlder, setShowOlder] = useState(false);
  const iq = summary?.iq_assessment || {};
  const timeline = summary?.progress_timeline || [];
  const visibleAssessments = showOlder ? assessments : assessments.slice(0, 3);

  // Real comparison between latest 2 assessments
  let comparisonNote = null;
  if (assessments.length >= 2) {
    const latest = assessments[0];
    const prev = assessments[1];
    const lMem = latest?.domain_scores?.['Working Memory']?.score;
    const pMem = prev?.domain_scores?.['Working Memory']?.score;
    if (typeof lMem === 'number' && typeof pMem === 'number') {
      const diff = Number((lMem - pMem).toFixed(1));
      comparisonNote = {
        label: 'Memory',
        prev: pMem,
        curr: lMem,
        text:
          diff > 0
            ? `Your memory performance improved by ${diff} points.`
            : diff < 0
            ? `Your memory performance changed by ${diff} points compared to your previous test.`
            : 'Your memory performance matched your previous test.',
      };
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Official IQ Score (Strictly Separate) */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Your IQ Score</span>
            <span className="rep-system-badge">{iq.available ? 'Authorized' : 'Official IQ Score: Not Available'}</span>
          </div>
          {iq.latest_result ? (
            <div className="summary-fields-grid">
              <div className="summary-field">
                <span className="field-lbl">Test</span>
                <span className="field-val" style={{ fontSize: '1rem' }}>{iq.latest_result.test_name}</span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Official IQ Score</span>
                <span className="field-val text-green">{iq.latest_result.iq_score}</span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Confidence Range</span>
                <span className="field-val">{iq.latest_result.confidence_interval || 'N/A'}</span>
              </div>
            </div>
          ) : (
            <p style={{ color: '#cbd5e1', lineHeight: 1.6 }}>
              An official IQ score requires a professionally validated test. Your NeuroTrace activities show your
              performance in different thinking tasks.
            </p>
          )}
        </div>
      </div>

      {/* Your Previous Results (Assessments) */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Your Previous Results</span>
            <button type="button" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }} onClick={onSaveReport}>
              Save Summary
            </button>
          </div>

          {comparisonNote && (
            <div
              style={{
                marginBottom: '1.25rem',
                padding: '0.9rem 1.1rem',
                borderRadius: 12,
                background: 'rgba(168,85,247,0.1)',
                border: '1px solid rgba(168,85,247,0.25)',
                color: '#f1f5f9',
                fontSize: '0.9rem',
              }}
            >
              Previous {comparisonNote.label} Performance: <strong>{comparisonNote.prev}/100</strong> • Current:{' '}
              <strong>{comparisonNote.curr}/100</strong> — {comparisonNote.text}
            </div>
          )}

          {assessments.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>
              No completed Thinking Skills Tests yet.{' '}
              <Link to="/iq-assessment" style={{ color: '#c084fc' }}>Take a test</Link>.
            </p>
          ) : (
            <>
              <div className="history-table-wrap">
                <table className="neuro-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Your Performance</th>
                      <th>Accuracy</th>
                      <th>Questions Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAssessments.map((a) => {
                      const tot = a.summary?.total_questions || 0;
                      const unans = a.summary?.unanswered_questions || 0;
                      return (
                        <tr key={a.id}>
                          <td>{new Date(a.completed_at).toLocaleDateString()}</td>
                          <td className="text-green">{a.summary?.cognitive_performance_score}/100</td>
                          <td>{a.summary?.accuracy_pct}%</td>
                          <td>{tot - unans} / {tot}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {assessments.length > 3 && (
                <div style={{ marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                    onClick={() => setShowOlder((p) => !p)}
                  >
                    {showOlder ? 'Show Latest 3 Only' : `View Older Results (${assessments.length - 3} more)`}
                  </button>
                </div>
              )}
            </>
          )}
          {saveMsg && <p style={{ color: '#a855f7', marginTop: '1rem', fontSize: '0.88rem' }}>{saveMsg}</p>}
        </div>
      </div>

      {/* Recent Game History */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Game History</span>
            <span className="rep-system-badge">{timeline.length} Games</span>
          </div>
          {timeline.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>
              No games played yet. <Link to="/brain-games" style={{ color: '#c084fc' }}>Play a Brain Game</Link>.
            </p>
          ) : (
            <div className="history-table-wrap">
              <table className="neuro-table">
                <thead>
                  <tr>
                    <th>Game</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {[...timeline].reverse().slice(0, 10).map((row) => (
                    <tr key={row.index}>
                      <td>{GAME_CATALOG.find((g) => g.slug === row.game_slug)?.name || row.game_slug}</td>
                      <td className="text-green">{Math.round(row.score)}/100</td>
                      <td>{row.accuracy}%</td>
                      <td>{new Date(row.played_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AIBrainCoachView({ summary, isAuthenticated, backendOnline }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  const domains = summary?.domains || {};
  const measured = Object.values(domains).filter((d) => d.measured);
  const recs = summary?.combined_report?.recommendations || summary?.recommendations || summary?.ml_analysis?.recommendations || [];

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAsking(true);

    try {
      if (isAuthenticated && backendOnline) {
        const res = await apiRequest('/api/coach/ask', {
          method: 'POST',
          body: JSON.stringify({ question: q }),
        });
        setMessages((prev) => [...prev, { role: 'coach', text: res.answer }]);
      } else {
        const lower = q.toLowerCase();
        let reply = '';
        if (lower.includes('iq')) {
          reply = summary?.iq_assessment?.available
            ? 'Your official IQ result is shown in your Previous Results.'
            : 'Official IQ Score: Not Available. Game scores are never converted into IQ scores.';
        } else if (lower.includes('diagnos') || lower.includes('medical') || lower.includes('neuron')) {
          reply = 'NeuroTrace AI does not provide medical diagnoses.';
        } else if (measured.length === 0) {
          reply = 'You have not played any games yet. Try a game in Brain Games to get simple tips.';
        } else {
          const top = [...measured].sort((a, b) => b.score - a.score)[0];
          reply = `You have played ${summary.total_games_completed} game(s). Your strongest area so far is ${top.domain} (${top.score}/100).`;
        }
        setMessages((prev) => [...prev, { role: 'coach', text: reply }]);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'coach', text: err.message }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="report-card-glow active">
      <div className="rep-card">
        <div className="rep-card-header">
          <span className="rep-card-label">AI Brain Coach</span>
          <span className="rep-system-badge">Simple Tips</span>
        </div>
        <p style={{ color: '#cbd5e1', lineHeight: 1.6, marginBottom: '1rem' }}>
          {summary?.total_games_completed > 0
            ? `You have completed ${summary.total_games_completed} game(s) so far.`
            : 'Play a brain game to get simple suggestions based on your real results.'}
        </p>

        {recs.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <h4 className="card-sub-title" style={{ marginBottom: '0.75rem' }}>Suggestions for You</h4>
            <ul className="sidebar-recs-list">
              {recs.slice(0, 3).map((r, i) => (
                <li key={i} className="sidebar-rec-item">
                  <span className="rec-bullet-dot"></span>
                  <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                    Try <strong style={{ color: '#f1f5f9' }}>{GAME_CATALOG.find((g) => g.slug === r.game_slug)?.name || r.game_slug}</strong> ({r.recommended_difficulty}).
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                padding: '0.85rem 1.1rem',
                borderRadius: 14,
                background: m.role === 'user' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#f1f5f9',
                fontSize: '0.9rem',
                whiteSpace: 'pre-line',
              }}
            >
              {m.text}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about your strengths, what to practise, or your IQ status..."
            style={{
              flex: 1,
              minWidth: 220,
              padding: '0.85rem 1rem',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#fff',
            }}
          />
          <button type="submit" className="cta-button" disabled={asking}>
            {asking ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function CognitiveAnalysisHub() {
  const { user, backendOnline } = useAuth();
  const [activeTab, setActiveTab] = useState('progress'); // progress | achievements | results | coach
  const [summary, setSummary] = useState(null);
  const [progress, setProgress] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [saveMsg, setSaveMsg] = useState('');

  const isAuthenticated = !user.is_local_only && Boolean(getStoredToken());

  useEffect(() => {
    Promise.all([
      fetchAnalysisSummary({ isAuthenticated, backendOnline }),
      fetchProgressSummary({ isAuthenticated, backendOnline, localSessions: getLocalSessions() }),
      fetchCognitiveAssessmentHistory({ isAuthenticated, backendOnline }),
    ])
      .then(([sum, prog, hist]) => {
        setSummary(sum);
        setProgress(prog);
        setAssessments(hist || []);
      })
      .catch(() => {});
  }, [isAuthenticated, backendOnline]);

  const handleSaveReport = async () => {
    setSaveMsg('');
    if (!isAuthenticated || !backendOnline) {
      setSaveMsg('Sign in with the backend running to save summary reports.');
      return;
    }
    try {
      const res = await apiRequest('/api/analysis/combined-report/save', { method: 'POST' });
      setSaveMsg(`Summary #${res.report_id} saved.`);
    } catch (err) {
      setSaveMsg(err.message);
    }
  };

  return (
    <div className="report-page" style={{ paddingTop: '2.5rem', paddingBottom: '5rem' }}>
      <Container>
        <div className="analysis-tabs-bar">
          <div className="difficulty-pills analysis-tabs-pills">
            <button type="button" className={`diff-pill ${activeTab === 'progress' ? 'active' : ''}`} onClick={() => setActiveTab('progress')}>
              Brain Progress
            </button>
            <button type="button" className={`diff-pill ${activeTab === 'achievements' ? 'active' : ''}`} onClick={() => setActiveTab('achievements')}>
              Achievements
            </button>
            <button type="button" className={`diff-pill ${activeTab === 'results' ? 'active' : ''}`} onClick={() => setActiveTab('results')}>
              Previous Results
            </button>
            <button type="button" className={`diff-pill ${activeTab === 'coach' ? 'active' : ''}`} onClick={() => setActiveTab('coach')}>
              AI Brain Coach
            </button>
          </div>
        </div>

        {activeTab === 'progress' && <BrainProgressView progress={progress} />}
        {activeTab === 'achievements' && <AchievementsAndChallengesView progress={progress} />}
        {activeTab === 'results' && (
          <PreviousResultsAndReportsView
            summary={summary}
            assessments={assessments}
            onSaveReport={handleSaveReport}
            saveMsg={saveMsg}
          />
        )}
        {activeTab === 'coach' && (
          <AIBrainCoachView summary={summary} isAuthenticated={isAuthenticated} backendOnline={backendOnline} />
        )}
      </Container>
    </div>
  );
}
