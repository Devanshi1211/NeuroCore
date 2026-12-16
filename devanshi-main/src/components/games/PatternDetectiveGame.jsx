import { useState, useRef } from 'react';

function generatePatternQuestion(difficulty) {
  const type = Math.floor(Math.random() * 3);
  let seq = [];
  let answer = 0;

  if (type === 0) {
    // Arithmetic progression
    const start = 2 + Math.floor(Math.random() * 10);
    const step = (difficulty === 'Hard' ? 4 : difficulty === 'Medium' ? 3 : 2) + Math.floor(Math.random() * 5);
    seq = [0, 1, 2, 3].map((i) => start + i * step);
    answer = start + 4 * step;
  } else if (type === 1) {
    // Alternating / increasing step
    const start = 1 + Math.floor(Math.random() * 6);
    const base = difficulty === 'Easy' ? 1 : 2;
    seq = [start];
    for (let i = 1; i < 4; i++) {
      seq.push(seq[i - 1] + base * i);
    }
    answer = seq[3] + base * 4;
  } else {
    // Geometric or Fibonacci-like
    const a = 1 + Math.floor(Math.random() * 4);
    const b = 2 + Math.floor(Math.random() * 4);
    seq = [a, b, a + b, a + 2 * b];
    answer = 2 * a + 3 * b;
  }

  const distractors = new Set([answer]);
  while (distractors.size < 4) {
    const offset = (Math.floor(Math.random() * 9) - 4) || 3;
    distractors.add(Math.max(1, answer + offset));
  }
  const options = Array.from(distractors).sort(() => Math.random() - 0.5);
  return { seq, answer, options };
}

const ROUNDS = { Easy: 6, Medium: 8, Hard: 10 };

export default function PatternDetectiveGame({ difficulty, elapsedMs, onFinish }) {
  const totalRounds = ROUNDS[difficulty] || 6;
  const [round, setRound] = useState(1);
  const [q, setQ] = useState(() => generatePatternQuestion(difficulty));
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const startRef = useRef(performance.now());

  const handleSelect = (opt) => {
    const rt = Math.round(performance.now() - startRef.current);
    const isCorrect = opt === q.answer;
    const nextC = correctCount + (isCorrect ? 1 : 0);
    const nextI = incorrectCount + (isCorrect ? 0 : 1);

    trialsRef.current.push({
      trial_index: round - 1,
      stimulus: q.seq.join(','),
      user_answer: String(opt),
      expected_answer: String(q.answer),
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
      setQ(generatePatternQuestion(difficulty));
      startRef.current = performance.now();
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Puzzle</span>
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
        <p style={{ color: '#94a3b8' }}>Complete the pattern:</p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {q.seq.map((val, i) => (
            <div
              key={i}
              style={{
                width: 64,
                height: 64,
                borderRadius: 14,
                background: 'rgba(168, 85, 247, 0.12)',
                border: '1px solid rgba(168, 85, 247, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                fontWeight: 700,
                color: '#fff',
              }}
            >
              {val}
            </div>
          ))}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px dashed #3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
              fontWeight: 700,
              color: '#60a5fa',
            }}
          >
            ?
          </div>
        </div>

        <div className="option-grid">
          {q.options.map((opt) => (
            <button key={opt} type="button" className="option-btn" onClick={() => handleSelect(opt)}>
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
