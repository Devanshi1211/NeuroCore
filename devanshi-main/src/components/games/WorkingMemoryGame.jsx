import { useState, useMemo, useRef } from 'react';

const SYMBOLS = ['◆', '▲', '●', '■', '★', '✦'];
const CONFIG = {
  Easy: { nBack: 1, length: 10 },
  Medium: { nBack: 2, length: 14 },
  Hard: { nBack: 3, length: 18 },
};

function buildSequence(length, nBack) {
  const seq = [];
  for (let i = 0; i < length; i++) {
    if (i >= nBack && Math.random() < 0.4) {
      seq.push(seq[i - nBack]);
    } else {
      seq.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
    }
  }
  return seq;
}

export default function WorkingMemoryGame({ difficulty, elapsedMs, onFinish }) {
  const cfg = CONFIG[difficulty] || CONFIG.Easy;
  const sequence = useMemo(() => buildSequence(cfg.length, cfg.nBack), [cfg.length, cfg.nBack]);
  const [step, setStep] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const startRef = useRef(performance.now());

  const canJudge = step >= cfg.nBack;
  const currentSymbol = sequence[step];

  const advance = (userSaysMatch) => {
    const rt = Math.round(performance.now() - startRef.current);
    let nextC = correctCount;
    let nextI = incorrectCount;

    if (canJudge) {
      const actualMatch = sequence[step] === sequence[step - cfg.nBack];
      const isCorrect = userSaysMatch === actualMatch;
      nextC += isCorrect ? 1 : 0;
      nextI += isCorrect ? 0 : 1;
      trialsRef.current.push({
        trial_index: step - cfg.nBack,
        stimulus: `${currentSymbol} (n-${cfg.nBack}=${sequence[step - cfg.nBack]})`,
        user_answer: userSaysMatch ? 'match' : 'no_match',
        expected_answer: actualMatch ? 'match' : 'no_match',
        is_correct: isCorrect,
        response_time_ms: rt,
      });
      setCorrectCount(nextC);
      setIncorrectCount(nextI);
    }

    if (step >= sequence.length - 1) {
      const judged = cfg.length - cfg.nBack;
      onFinish({
        score: judged > 0 ? (nextC / judged) * 100 : 100,
        correct_count: nextC,
        incorrect_count: nextI,
        trials: trialsRef.current,
      });
    } else {
      setStep((s) => s + 1);
      startRef.current = performance.now();
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Mode</span>
          <span className="hud-val">{cfg.nBack}-Back</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Step</span>
          <span className="hud-val">{step + 1} / {cfg.length}</span>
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
        <p style={{ color: '#94a3b8' }}>
          {canJudge
            ? `Does this match the symbol from ${cfg.nBack} step(s) ago?`
            : `Memorize this symbol (${step + 1}/${cfg.nBack} before judging begins)`}
        </p>

        <div
          style={{
            width: 110,
            height: 110,
            borderRadius: 24,
            background: 'rgba(168, 85, 247, 0.14)',
            border: '1px solid rgba(168, 85, 247, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3.2rem',
            color: '#fff',
          }}
        >
          {currentSymbol}
        </div>

        {canJudge ? (
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="button" className="option-btn" onClick={() => advance(true)}>
              Match
            </button>
            <button type="button" className="option-btn" onClick={() => advance(false)}>
              No Match
            </button>
          </div>
        ) : (
          <button type="button" className="cta-button" onClick={() => advance(false)}>
            Next Symbol
          </button>
        )}
      </div>
    </div>
  );
}
