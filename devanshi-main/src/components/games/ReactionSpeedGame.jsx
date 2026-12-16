import { useState, useEffect, useRef } from 'react';

const TRIALS_BY_DIFF = { Easy: 5, Medium: 7, Hard: 10 };

export default function ReactionSpeedGame({ difficulty, elapsedMs, onFinish }) {
  const totalTrials = TRIALS_BY_DIFF[difficulty] || 5;
  const [trial, setTrial] = useState(1);
  const [state, setState] = useState('waiting'); // waiting | ready | result
  const [lastRt, setLastRt] = useState(null);
  const [falseStarts, setFalseStarts] = useState(0);
  const [hits, setHits] = useState(0);
  const trialsRef = useRef([]);
  const greenTimeRef = useRef(0);
  const timeoutRef = useRef(null);

  const armTrial = () => {
    setState('waiting');
    const minDelay = difficulty === 'Hard' ? 900 : 1200;
    const delay = minDelay + Math.random() * 2000;
    timeoutRef.current = setTimeout(() => {
      greenTimeRef.current = performance.now();
      setState('ready');
    }, delay);
  };

  useEffect(() => {
    armTrial();
    return () => clearTimeout(timeoutRef.current);
  }, [trial, difficulty]);

  const handlePadClick = () => {
    if (state === 'waiting') {
      clearTimeout(timeoutRef.current);
      setFalseStarts((f) => f + 1);
      setLastRt('Too early! Wait for green.');
      trialsRef.current.push({
        trial_index: trial - 1,
        stimulus: 'false_start',
        user_answer: 'early_click',
        expected_answer: 'wait_for_green',
        is_correct: false,
        response_time_ms: 0,
      });
      setTimeout(() => armTrial(), 800);
      return;
    }

    if (state === 'ready') {
      const rt = Math.round(performance.now() - greenTimeRef.current);
      setLastRt(`${rt} ms`);
      const nextHits = hits + 1;
      setHits(nextHits);
      trialsRef.current.push({
        trial_index: trial - 1,
        stimulus: 'green_signal',
        user_answer: `${rt}ms`,
        expected_answer: '<1000ms',
        is_correct: true,
        response_time_ms: rt,
      });

      if (trial >= totalTrials) {
        const validRts = trialsRef.current.filter((t) => t.is_correct).map((t) => t.response_time_ms);
        const avgRt = validRts.reduce((a, b) => a + b, 0) / Math.max(validRts.length, 1);
        const speedScore = Math.max(10, Math.min(100, 115 - avgRt / 10));
        onFinish({
          score: speedScore,
          correct_count: nextHits,
          incorrect_count: falseStarts,
          trials: trialsRef.current,
        });
      } else {
        setState('result');
        setTimeout(() => setTrial((t) => t + 1), 650);
      }
    }
  };

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Trial</span>
          <span className="hud-val">{trial} / {totalTrials}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Last Reaction</span>
          <span className="hud-val text-blue">{lastRt || '—'}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">False Starts</span>
          <span className="hud-val text-red">{falseStarts}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Time</span>
          <span className="hud-val">{(elapsedMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      <div className="game-stage">
        <div
          role="button"
          tabIndex={0}
          className={`reaction-pad ${state === 'ready' ? 'ready' : state === 'waiting' ? 'waiting' : 'idle'}`}
          onClick={handlePadClick}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') handlePadClick();
          }}
        >
          {state === 'waiting' && 'Wait for Green...'}
          {state === 'ready' && 'CLICK NOW!'}
          {state === 'result' && `Recorded: ${lastRt}`}
        </div>
      </div>
    </div>
  );
}
