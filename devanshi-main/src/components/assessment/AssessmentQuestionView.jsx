import { useState, useEffect } from 'react';

function PolyominoSVG({ coords, cellSize = 18 }) {
  const maxR = Math.max(...coords.map(([r]) => r)) + 1;
  const maxC = Math.max(...coords.map(([, c]) => c)) + 1;
  const set = new Set(coords.map(([r, c]) => `${r},${c}`));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${maxC}, ${cellSize}px)`,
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
              width: cellSize,
              height: cellSize,
              borderRadius: 4,
              background: filled ? 'linear-gradient(135deg, #3b82f6, #a855f7)' : 'rgba(255,255,255,0.03)',
            }}
          />
        );
      })}
    </div>
  );
}

function VisualStimulus({ visual }) {
  if (!visual) return null;

  if (visual.kind === 'sequence') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', margin: '1rem 0' }}>
        {visual.steps.map((step, idx) => (
          <div
            key={idx}
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              gap: '0.4rem',
              alignItems: 'center',
            }}
          >
            {Array.from({ length: step.count }, (_, j) => (
              <span
                key={j}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: step.shape === 'circle' ? '50%' : 4,
                  background: step.color,
                  display: 'inline-block',
                }}
              />
            ))}
          </div>
        ))}
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: 14,
            border: '1px dashed #3b82f6',
            color: '#60a5fa',
            fontWeight: 700,
          }}
        >
          ?
        </div>
      </div>
    );
  }

  if (visual.kind === 'arrows') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', margin: '1rem 0' }}>
        {visual.dirs.map((deg, idx) => (
          <div
            key={idx}
            style={{
              width: 60,
              height: 60,
              borderRadius: 14,
              background: 'rgba(168,85,247,0.1)',
              border: '1px solid rgba(168,85,247,0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" style={{ transform: `rotate(${deg}deg)` }}>
              <path d="M12 4l-6 7h4v9h4v-9h4z" fill="#c084fc" />
            </svg>
          </div>
        ))}
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 14,
            border: '1px dashed #3b82f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#60a5fa',
            fontWeight: 800,
          }}
        >
          ?
        </div>
      </div>
    );
  }

  if (visual.kind === 'polyomino_choice') {
    return (
      <div style={{ margin: '1rem 0' }}>
        <p style={{ color: '#94a3b8', fontSize: '0.82rem', marginBottom: '0.5rem', textAlign: 'center' }}>
          Reference Shape
        </p>
        <div
          style={{
            display: 'inline-block',
            padding: '1rem 1.25rem',
            borderRadius: 16,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '1rem',
          }}
        >
          <PolyominoSVG coords={visual.reference} cellSize={20} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem' }}>
          {visual.candidates.map((c) => (
            <div
              key={c.label}
              style={{
                padding: '0.85rem',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.5rem' }}>{c.label}</div>
              <PolyominoSVG coords={c.coords} cellSize={14} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export default function AssessmentQuestionView({
  question,
  selectedAnswer,
  onSelectAnswer,
  memoryRevealedIds,
  onMemoryShown,
}) {
  const isMemory = question.question_type === 'memory_recall';
  const alreadyCompletedReveal = Boolean(memoryRevealedIds?.[question.id]);
  const [memPhase, setMemPhase] = useState(alreadyCompletedReveal ? 'recall' : 'ready'); // ready | showing | recall

  useEffect(() => {
    setMemPhase(alreadyCompletedReveal ? 'recall' : 'ready');
  }, [question.id, alreadyCompletedReveal]);

  const startMemoryReveal = () => {
    setMemPhase('showing');
    setTimeout(() => {
      setMemPhase('recall');
      onMemoryShown?.(question.id);
    }, question.viewMs || 3200);
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem', alignItems: 'center' }}>
        <span className="game-domain-badge">{question.domain}</span>
        <span className="rep-system-badge">{question.difficulty}</span>
        {question.construct && (
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
            {question.construct}{question.research_basis ? ` • ${question.research_basis}` : ''}
          </span>
        )}
      </div>

      <h3 style={{ color: '#f8fafc', fontSize: '1.22rem', lineHeight: 1.5, marginBottom: '1.25rem' }}>
        {question.prompt}
      </h3>

      {question.visual && (
        <div style={{ textAlign: 'center' }}>
          <VisualStimulus visual={question.visual} />
        </div>
      )}

      {isMemory ? (
        <div>
          {memPhase === 'ready' && (
            <div className="game-stage" style={{ minHeight: 180 }}>
              <p style={{ color: '#94a3b8', textAlign: 'center' }}>
                This Working Memory item displays the sequence once for {((question.viewMs || 3200) / 1000).toFixed(1)}s.
              </p>
              <button type="button" className="cta-button" onClick={startMemoryReveal}>
                Reveal Sequence
              </button>
            </div>
          )}

          {memPhase === 'showing' && (
            <div className="game-stage" style={{ minHeight: 180 }}>
              <span style={{ color: '#a855f7', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Memorize Now
              </span>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#fff', letterSpacing: '0.08em' }}>
                {question.memoryPayload}
              </div>
            </div>
          )}

          {memPhase === 'recall' && (
            <div className="option-grid" style={{ maxWidth: '100%' }}>
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className="option-btn"
                  style={
                    selectedAnswer === opt
                      ? {
                          background: 'rgba(168, 85, 247, 0.28)',
                          borderColor: '#a855f7',
                          color: '#fff',
                        }
                      : undefined
                  }
                  onClick={() => onSelectAnswer(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="option-grid" style={{ maxWidth: '100%' }}>
          {question.options.map((opt) => (
            <button
              key={opt}
              type="button"
              className="option-btn"
              style={
                selectedAnswer === opt
                  ? {
                      background: 'rgba(168, 85, 247, 0.28)',
                      borderColor: '#a855f7',
                      color: '#fff',
                    }
                  : undefined
              }
              onClick={() => onSelectAnswer(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
