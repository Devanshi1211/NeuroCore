import { useState, useRef } from 'react';

function makeMathQuestion(difficulty) {
  const maxNum = difficulty === 'Hard' ? 45 : difficulty === 'Medium' ? 25 : 12;
  const a = 2 + Math.floor(Math.random() * maxNum);
  const b = 2 + Math.floor(Math.random() * maxNum);
  const ops = difficulty === 'Easy' ? ['+', '-'] : ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];

  let ans = 0;
  if (op === '+') ans = a + b;
  else if (op === '-') ans = a - b;
  else ans = a * b;

  const opts = new Set([ans]);
  while (opts.size < 4) {
    const delta = (Math.floor(Math.random() * 11) - 5) || 2;
    opts.add(ans + delta);
  }
  return {
    prompt: `${a} ${op} ${b} = ?`,
    answer: ans,
    options: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

const ROUNDS = { Easy: 8, Medium: 12, Hard: 15 };

export default function NumberChallengeGame({ difficulty, elapsedMs, onFinish }) {
  const totalRounds = ROUNDS[difficulty] || 8;
  const [round, setRound] = useState(1);
  const [q, setQ] = useState(() => makeMathQuestion(difficulty));
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const startRef = useRef(performance.now());

  const handleAnswer = (opt) => {
    const rt = Math.round(performance.now() - startRef.current);
    const isCorrect = opt === q.answer;
    const nextC = correctCount + (isCorrect ? 1 : 0);
    const nextI = incorrectCount + (isCorrect ? 0 : 1);

    trialsRef.current.push({
      trial_index: round - 1,
      stimulus: q.prompt,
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
      setQ(makeMathQuestion(difficulty));
      startRef.current = performance.now();
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Problem</span>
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
        <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#fff' }}>{q.prompt}</div>
        <div className="option-grid">
          {q.options.map((opt) => (
            <button key={opt} type="button" className="option-btn" onClick={() => handleAnswer(opt)}>
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
