import { useState, useEffect, useRef } from 'react';

const CONFIG = {
  Easy: { grid: 3, targets: 3, rounds: 5, viewMs: 1400 },
  Medium: { grid: 4, targets: 5, rounds: 6, viewMs: 1200 },
  Hard: { grid: 5, targets: 7, rounds: 7, viewMs: 1000 },
};

export default function MemoryMatrixGame({ difficulty, elapsedMs, onFinish }) {
  const cfg = CONFIG[difficulty] || CONFIG.Easy;
  const [round, setRound] = useState(1);
  const [targets, setTargets] = useState([]);
  const [selected, setSelected] = useState([]);
  const [phase, setPhase] = useState('memorize'); // memorize | recall | feedback
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const recallStartRef = useRef(0);

  const setupRound = () => {
    const totalCells = cfg.grid * cfg.grid;
    const indices = Array.from({ length: totalCells }, (_, i) => i).sort(() => Math.random() - 0.5);
    setTargets(indices.slice(0, cfg.targets));
    setSelected([]);
    setPhase('memorize');
  };

  useEffect(() => {
    setupRound();
  }, [round, difficulty]);

  useEffect(() => {
    if (phase !== 'memorize') return;
    const t = setTimeout(() => {
      setPhase('recall');
      recallStartRef.current = performance.now();
    }, cfg.viewMs);
    return () => clearTimeout(t);
  }, [phase, cfg.viewMs]);

  const handleCellClick = (idx) => {
    if (phase !== 'recall' || selected.includes(idx)) return;
    const nextSelected = [...selected, idx];
    setSelected(nextSelected);

    if (nextSelected.length >= targets.length) {
      const rt = Math.round(performance.now() - recallStartRef.current);
      const hits = nextSelected.filter((c) => targets.includes(c)).length;
      const isRoundCorrect = hits === targets.length;
      const nextCorrect = correctCount + (isRoundCorrect ? 1 : 0);
      const nextIncorrect = incorrectCount + (isRoundCorrect ? 0 : 1);

      trialsRef.current.push({
        trial_index: round - 1,
        stimulus: `grid-${cfg.grid}x${cfg.grid}-t${cfg.targets}`,
        user_answer: nextSelected.join(','),
        expected_answer: targets.join(','),
        is_correct: isRoundCorrect,
        response_time_ms: rt,
      });

      setCorrectCount(nextCorrect);
      setIncorrectCount(nextIncorrect);
      setPhase('feedback');

      setTimeout(() => {
        if (round >= cfg.rounds) {
          const score = (nextCorrect / cfg.rounds) * 100;
          onFinish({
            score,
            correct_count: nextCorrect,
            incorrect_count: nextIncorrect,
            trials: trialsRef.current,
          });
        } else {
          setRound((r) => r + 1);
        }
      }, 650);
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Round</span>
          <span className="hud-val">{round} / {cfg.rounds}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Correct</span>
          <span className="hud-val text-green">{correctCount}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Time</span>
          <span className="hud-val">{(elapsedMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      <div className="game-stage">
        <p style={{ color: '#94a3b8', fontWeight: 600 }}>
          {phase === 'memorize'
            ? 'Memorize the highlighted tiles...'
            : phase === 'recall'
            ? `Select ${cfg.targets - selected.length} tile(s)`
            : 'Checking...'}
        </p>
        <div className="matrix-grid" style={{ gridTemplateColumns: `repeat(${cfg.grid}, auto)` }}>
          {Array.from({ length: cfg.grid * cfg.grid }, (_, idx) => {
            const isTarget = targets.includes(idx);
            const isSelected = selected.includes(idx);
            let cls = 'matrix-cell';
            if (phase === 'memorize' && isTarget) cls += ' lit';
            else if (phase === 'recall' && isSelected) cls += ' lit';
            else if (phase === 'feedback') {
              if (isSelected && isTarget) cls += ' correct';
              else if (isSelected && !isTarget) cls += ' wrong';
              else if (isTarget) cls += ' lit';
            }
            return (
              <button
                key={idx}
                type="button"
                className={cls}
                onClick={() => handleCellClick(idx)}
                aria-label={`Grid cell ${idx + 1}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
