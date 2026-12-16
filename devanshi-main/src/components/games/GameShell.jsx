import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export function computeConsistency(trials) {
  if (!trials || trials.length < 2) return 100;
  const rts = trials.map((t) => t.response_time_ms).filter((v) => v > 0);
  if (rts.length < 2) return 100;
  const mean = rts.reduce((a, b) => a + b, 0) / rts.length;
  if (mean <= 0) return 100;
  const variance = rts.reduce((a, b) => a + (b - mean) ** 2, 0) / rts.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - Math.min(cv, 1)) * 100)));
}

export default function GameShell({
  game,
  difficulty,
  onDifficultyChange,
  onBack,
  onComplete,
  children,
}) {
  const [phase, setPhase] = useState('instructions'); // instructions | playing | paused | results
  const [elapsedMs, setElapsedMs] = useState(0);
  const [resultData, setResultData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [rewardInfo, setRewardInfo] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const timerRef = useRef(null);
  const clientKeyRef = useRef('');
  const finishedRef = useRef(false);

  useEffect(() => {
    if (phase === 'playing') {
      timerRef.current = setInterval(() => {
        setElapsedMs((prev) => prev + 100);
      }, 100);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const handleStart = () => {
    setElapsedMs(0);
    setResultData(null);
    setSavedNotice('');
    setRewardInfo(null);
    finishedRef.current = false;
    clientKeyRef.current = `game-${game.slug}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setRunKey((k) => k + 1);
    setPhase('playing');
  };

  const handleRestart = () => {
    handleStart();
  };

  const handleFinish = async (summary) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const trials = summary.trials || [];
    const total = summary.correct_count + summary.incorrect_count;
    const accuracy = total > 0 ? Number(((summary.correct_count / total) * 100).toFixed(1)) : 0;
    const avgRt =
      trials.length > 0
        ? Number((trials.reduce((a, t) => a + t.response_time_ms, 0) / trials.length).toFixed(1))
        : 0;
    const consistency = computeConsistency(trials);

    const payload = {
      game_slug: game.slug,
      domain: game.domain,
      difficulty,
      score: Number(summary.score.toFixed(1)),
      accuracy,
      avg_response_time_ms: avgRt,
      correct_count: summary.correct_count,
      incorrect_count: summary.incorrect_count,
      completion_time_ms: elapsedMs,
      consistency_score: consistency,
      client_session_key: clientKeyRef.current,
      metadata_json: summary.metadata || {},
      trials,
    };

    setResultData(payload);
    setPhase('results');
    setSaving(true);
    try {
      const resp = await onComplete(payload);
      setRewardInfo({
        xp_earned: resp?.xp_earned || 0,
        newly_unlocked_achievements: resp?.newly_unlocked_achievements || [],
        completed_challenges: resp?.completed_challenges || [],
      });
      setSavedNotice('Nice work! Your game result is saved.');
    } catch (err) {
      setSavedNotice(err?.message || 'Saved locally.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="report-card-glow active">
      <div className="rep-card">
        <div className="game-shell-header">
          <div>
            <span className="game-domain-badge">{game.domain}</span>
            <h2 className="game-card-title">{game.name}</h2>
          </div>

          <div className="game-controls-row">
            {phase === 'instructions' && (
              <div className="difficulty-pills">
                {['Easy', 'Medium', 'Hard'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`diff-pill ${difficulty === lvl ? 'active' : ''}`}
                    onClick={() => onDifficultyChange(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            )}

            {phase === 'playing' && (
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setPhase('paused')}>
                  Pause
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleRestart}>
                  Restart
                </button>
              </>
            )}

            {phase === 'paused' && (
              <>
                <button type="button" className="btn btn-primary" onClick={() => setPhase('playing')}>
                  Resume
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleRestart}>
                  Restart
                </button>
              </>
            )}

            <button type="button" className="btn btn-secondary" onClick={onBack}>
              All Games
            </button>
          </div>
        </div>

        {phase === 'instructions' && (
          <div className="game-stage">
            <h3 style={{ color: '#fff', fontSize: '1.25rem' }}>Instructions ({difficulty})</h3>
            <p style={{ color: '#94a3b8', maxWidth: 560, textAlign: 'center', lineHeight: 1.6 }}>
              {game.instructions}
            </p>
            <button type="button" className="cta-button" onClick={handleStart}>
              Start Game
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="game-stage">
            <h3 style={{ color: '#fff', fontSize: '1.35rem' }}>Game Paused</h3>
            <p style={{ color: '#94a3b8' }}>Elapsed Time: {(elapsedMs / 1000).toFixed(1)}s</p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="button" className="cta-button" onClick={() => setPhase('playing')}>
                Resume
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleRestart}>
                Restart
              </button>
            </div>
          </div>
        )}

        {phase === 'playing' &&
          children({
            key: runKey,
            difficulty,
            elapsedMs,
            onFinish: handleFinish,
          })}

        {phase === 'results' && resultData && (
          <div className="game-stage">
            <span className="rep-system-badge">SESSION COMPLETE</span>
            <h3 style={{ color: '#fff', fontSize: '1.5rem' }}>{game.name} Results</h3>
            <div className="game-hud" style={{ width: '100%' }}>
              <div className="hud-box">
                <span className="hud-lbl">Score</span>
                <span className="hud-val text-green">{resultData.score}</span>
              </div>
              <div className="hud-box">
                <span className="hud-lbl">Accuracy</span>
                <span className="hud-val">{resultData.accuracy}%</span>
              </div>
              <div className="hud-box">
                <span className="hud-lbl">Avg Response</span>
                <span className="hud-val text-blue">{resultData.avg_response_time_ms} ms</span>
              </div>
              <div className="hud-box">
                <span className="hud-lbl">Correct / Wrong</span>
                <span className="hud-val">
                  {resultData.correct_count} / {resultData.incorrect_count}
                </span>
              </div>
              <div className="hud-box">
                <span className="hud-lbl">Consistency</span>
                <span className="hud-val">{resultData.consistency_score}%</span>
              </div>
            </div>

            <p style={{ color: '#cbd5e1', fontSize: '0.95rem', textAlign: 'center', maxWidth: 600 }}>
              {saving ? 'Saving your score...' : savedNotice}
            </p>

            {rewardInfo && rewardInfo.xp_earned > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                style={{
                  padding: '0.85rem 1.25rem',
                  borderRadius: 14,
                  background: 'rgba(168, 85, 247, 0.14)',
                  border: '1px solid rgba(168, 85, 247, 0.35)',
                  textAlign: 'center',
                }}
              >
                <div style={{ color: '#e9d5ff', fontWeight: 700, fontSize: '1.05rem' }}>
                  +{rewardInfo.xp_earned} XP Earned!
                </div>
                {rewardInfo.completed_challenges?.length > 0 && (
                  <div style={{ color: '#86efac', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    Daily Challenge Complete: {rewardInfo.completed_challenges.join(', ')}
                  </div>
                )}
                {rewardInfo.newly_unlocked_achievements?.length > 0 && (
                  <div style={{ color: '#fde047', fontSize: '0.88rem', fontWeight: 600, marginTop: '0.35rem' }}>
                    Badge Unlocked: {rewardInfo.newly_unlocked_achievements.map((a) => a.title).join(', ')}!
                  </div>
                )}
              </motion.div>
            )}

            <p style={{ color: '#64748b', fontSize: '0.8rem', textAlign: 'center' }}>
              Game scores and XP show your activity performance and are not IQ scores.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="cta-button" onClick={handleRestart}>
                Play Again
              </button>
              <button type="button" className="btn btn-secondary" onClick={onBack}>
                Back to Brain Games
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
