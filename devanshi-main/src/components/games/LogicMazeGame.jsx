import { useState, useEffect, useRef, useCallback } from 'react';

const MAZE_PRESETS = {
  Easy: {
    size: 5,
    walls: ['0,2', '1,2', '3,1', '3,2', '2,4'],
    optimal: 8,
  },
  Medium: {
    size: 6,
    walls: ['0,2', '1,2', '2,2', '2,4', '3,1', '4,1', '4,3', '4,4'],
    optimal: 10,
  },
  Hard: {
    size: 7,
    walls: ['0,2', '1,2', '2,2', '2,4', '3,4', '4,1', '4,2', '4,4', '5,4', '5,1'],
    optimal: 12,
  },
};

export default function LogicMazeGame({ difficulty, elapsedMs, onFinish }) {
  const cfg = MAZE_PRESETS[difficulty] || MAZE_PRESETS.Easy;
  const goal = [cfg.size - 1, cfg.size - 1];
  const [pos, setPos] = useState([0, 0]);
  const [moves, setMoves] = useState(0);
  const [wallHits, setWallHits] = useState(0);
  const trialsRef = useRef([]);
  const lastMoveRef = useRef(performance.now());

  const move = useCallback(
    (dr, dc) => {
      const nr = pos[0] + dr;
      const nc = pos[1] + dc;
      const rt = Math.round(performance.now() - lastMoveRef.current);
      lastMoveRef.current = performance.now();

      if (nr < 0 || nc < 0 || nr >= cfg.size || nc >= cfg.size || cfg.walls.includes(`${nr},${nc}`)) {
        setWallHits((w) => w + 1);
        trialsRef.current.push({
          trial_index: trialsRef.current.length,
          stimulus: `from=${pos[0]},${pos[1]}`,
          user_answer: `${nr},${nc}`,
          expected_answer: 'valid_path',
          is_correct: false,
          response_time_ms: rt,
        });
        return;
      }

      const nextMoves = moves + 1;
      setPos([nr, nc]);
      setMoves(nextMoves);
      trialsRef.current.push({
        trial_index: trialsRef.current.length,
        stimulus: `from=${pos[0]},${pos[1]}`,
        user_answer: `${nr},${nc}`,
        expected_answer: 'valid_path',
        is_correct: true,
        response_time_ms: rt,
      });

      if (nr === goal[0] && nc === goal[1]) {
        const efficiency = Math.min(100, Math.round((cfg.optimal / Math.max(nextMoves, 1)) * 100));
        const penalty = wallHits * 5;
        onFinish({
          score: Math.max(10, efficiency - penalty),
          correct_count: nextMoves,
          incorrect_count: wallHits,
          trials: trialsRef.current,
          metadata: { optimal_moves: cfg.optimal, actual_moves: nextMoves },
        });
      }
    },
    [pos, moves, wallHits, cfg, goal, onFinish]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div>
      <div className="game-hud">
        <div className="hud-box">
          <span className="hud-lbl">Moves</span>
          <span className="hud-val">{moves}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Optimal</span>
          <span className="hud-val text-blue">{cfg.optimal}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Blocked Hits</span>
          <span className="hud-val text-red">{wallHits}</span>
        </div>
        <div className="hud-box">
          <span className="hud-lbl">Time</span>
          <span className="hud-val">{(elapsedMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      <div className="game-stage">
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
          Navigate from P to G using arrow keys or buttons below:
        </p>

        <div className="maze-grid" style={{ gridTemplateColumns: `repeat(${cfg.size}, auto)` }}>
          {Array.from({ length: cfg.size * cfg.size }, (_, idx) => {
            const r = Math.floor(idx / cfg.size);
            const c = idx % cfg.size;
            const isPlayer = pos[0] === r && pos[1] === c;
            const isGoal = goal[0] === r && goal[1] === c;
            const isWall = cfg.walls.includes(`${r},${c}`);
            let cls = 'maze-cell';
            if (isWall) cls += ' wall';
            else if (isPlayer) cls += ' player';
            else if (isGoal) cls += ' goal';

            return (
              <div key={idx} className={cls}>
                {isPlayer ? 'P' : isGoal ? 'G' : isWall ? '■' : ''}
              </div>
            );
          })}
        </div>

        <div className="dpad-controls">
          <div></div>
          <button type="button" className="option-btn" style={{ padding: '0.5rem' }} onClick={() => move(-1, 0)}>↑</button>
          <div></div>
          <button type="button" className="option-btn" style={{ padding: '0.5rem' }} onClick={() => move(0, -1)}>←</button>
          <button type="button" className="option-btn" style={{ padding: '0.5rem' }} onClick={() => move(1, 0)}>↓</button>
          <button type="button" className="option-btn" style={{ padding: '0.5rem' }} onClick={() => move(0, 1)}>→</button>
        </div>
      </div>
    </div>
  );
}
