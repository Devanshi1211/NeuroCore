import { useState, useEffect, useRef } from 'react';

const COLORS = [
  { name: 'RED', hex: '#ef4444' },
  { name: 'BLUE', hex: '#3b82f6' },
  { name: 'GREEN', hex: '#22c55e' },
  { name: 'YELLOW', hex: '#eab308' },
];

const ROUNDS_BY_DIFF = { Easy: 10, Medium: 14, Hard: 18 };

export default function StroopTestGame({ difficulty, elapsedMs, onFinish }) {
  const totalRounds = ROUNDS_BY_DIFF[difficulty] || 10;
  const [round, setRound] = useState(1);
  const [stimulus, setStimulus] = useState({ word: 'RED', ink: COLORS[1] });
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const startRef = useRef(performance.now());

  const nextTrial = () => {
    const wordObj = COLORS[Math.floor(Math.random() * COLORS.length)];
    let inkObj = COLORS[Math.floor(Math.random() * COLORS.length)];
    if (difficulty !== 'Easy' && Math.random() < 0.8) {
      const others = COLORS.filter((c) => c.name !== wordObj.name);
      inkObj = others[Math.floor(Math.random() * others.length)];
    }
    setStimulus({ word: wordObj.name, ink: inkObj });
    startRef.current = performance.now();
  };

  useEffect(() => {
    nextTrial();
  }, [round, difficulty]);

  const handleAnswer = (chosenName) => {
    const rt = Math.round(performance.now() - startRef.current);
    const isCorrect = chosenName === stimulus.ink.name;
    const nextC = correctCount + (isCorrect ? 1 : 0);
    const nextI = incorrectCount + (isCorrect ? 0 : 1);

    trialsRef.current.push({
      trial_index: round - 1,
      stimulus: `word=${stimulus.word}|ink=${stimulus.ink.name}`,
      user_answer: chosenName,
      expected_answer: stimulus.ink.name,
      is_correct: isCorrect,
      response_time_ms: rt,
    });

    setCorrectCount(nextC);
    setIncorrectCount(nextI);

    if (round >= totalRounds) {
      onFinish({
        score: (nextC / totalRounds) * 100,
        correct_count: nextC,
        incorrect_count: nextI,
        trials: trialsRef.current,
      });
    } else {
      setRound((r) => r + 1);
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Trial</span>
          <span className="hud-val">{round} / {totalRounds}</span>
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
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Select the INK COLOR of the word:</p>
        <div
          style={{
            fontSize: '3.25rem',
            fontWeight: 800,
            color: stimulus.ink.hex,
            letterSpacing: '0.06em',
            padding: '1rem 2rem',
          }}
        >
          {stimulus.word}
        </div>
        <div className="option-grid">
          {COLORS.map((c) => (
            <button
              key={c.name}
              type="button"
              className="option-btn"
              onClick={() => handleAnswer(c.name)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
