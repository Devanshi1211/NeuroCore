import { useState, useRef } from 'react';

const BASE_SHAPES = [
  [[0, 0], [0, 1], [1, 1], [2, 1]], // L
  [[0, 1], [1, 0], [1, 1], [1, 2]], // T
  [[0, 0], [0, 1], [1, 1], [1, 2]], // Z
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], // W-ish
];

function normalizeCoords(coords) {
  const minR = Math.min(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  return coords.map(([r, c]) => [r - minR, c - minC]);
}

function rotate90(coords) {
  return normalizeCoords(coords.map(([r, c]) => [c, -r]));
}

function mirrorX(coords) {
  return normalizeCoords(coords.map(([r, c]) => [r, -c]));
}

function buildQuestion() {
  const base = BASE_SHAPES[Math.floor(Math.random() * BASE_SHAPES.length)];
  const rotSteps = 1 + Math.floor(Math.random() * 3);
  let rotated = base;
  for (let i = 0; i < rotSteps; i++) rotated = rotate90(rotated);

  const mirrored1 = mirrorX(base);
  const mirrored2 = rotate90(mirrored1);
  const mirrored3 = rotate90(mirrored2);

  const candidates = [
    { coords: rotated, isMatch: true },
    { coords: mirrored1, isMatch: false },
    { coords: mirrored2, isMatch: false },
    { coords: mirrored3, isMatch: false },
  ].sort(() => Math.random() - 0.5);

  return { reference: base, candidates };
}

function MiniShape({ coords, size = 18 }) {
  const maxR = Math.max(...coords.map(([r]) => r)) + 1;
  const maxC = Math.max(...coords.map(([, c]) => c)) + 1;
  const set = new Set(coords.map(([r, c]) => `${r},${c}`));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${maxC}, ${size}px)`,
        gap: 3,
        justifyContent: 'center',
      }}
    >
      {Array.from({ length: maxR * maxC }, (_, i) => {
        const r = Math.floor(i / maxC);
        const c = i % maxC;
        const filled = set.has(`${r},${c}`);
        return (
          <div
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: 4,
              background: filled ? 'linear-gradient(135deg, #06b6d4, #a855f7)' : 'rgba(255,255,255,0.03)',
            }}
          />
        );
      })}
    </div>
  );
}

const ROUNDS = { Easy: 5, Medium: 7, Hard: 9 };

export default function SpatialRotationGame({ difficulty, elapsedMs, onFinish }) {
  const totalRounds = ROUNDS[difficulty] || 5;
  const [round, setRound] = useState(1);
  const [q, setQ] = useState(() => buildQuestion());
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const trialsRef = useRef([]);
  const startRef = useRef(performance.now());

  const handleChoose = (cand, idx) => {
    const rt = Math.round(performance.now() - startRef.current);
    const isCorrect = cand.isMatch;
    const nextC = correctCount + (isCorrect ? 1 : 0);
    const nextI = incorrectCount + (isCorrect ? 0 : 1);

    trialsRef.current.push({
      trial_index: round - 1,
      stimulus: `shape-round-${round}`,
      user_answer: `cand-${idx}`,
      expected_answer: 'rotated_match',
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
      setQ(buildQuestion());
      startRef.current = performance.now();
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Round</span>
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
        <p style={{ color: '#94a3b8' }}>Reference Shape:</p>
        <div style={{ padding: '1rem 1.5rem', background: 'rgba(255,255,255,0.03)', borderRadius: 16 }}>
          <MiniShape coords={q.reference} size={22} />
        </div>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Select the pure rotation (not mirrored):</p>
        <div className="option-grid">
          {q.candidates.map((cand, idx) => (
            <button
              key={idx}
              type="button"
              className="option-btn"
              style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 96 }}
              onClick={() => handleChoose(cand, idx)}
            >
              <MiniShape coords={cand.coords} size={16} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
