export default function GameCardIllustration({ slug }) {
  return (
    <div className="game-card-thumb" aria-hidden="true">
      <svg viewBox="0 0 240 100" className="game-card-svg">
        <defs>
          <linearGradient id={`grad-${slug}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>

        {slug === 'memory-matrix' && (
          <g transform="translate(76, 10)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const lit = (r === 0 && c === 1) || (r === 1 && c === 0) || (r === 2 && c === 2);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 30}
                    y={r * 28}
                    width="24"
                    height="22"
                    rx="6"
                    fill={lit ? `url(#grad-${slug})` : 'rgba(255,255,255,0.06)'}
                    stroke={lit ? '#e9d5ff' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="1.2"
                  />
                );
              })
            )}
          </g>
        )}

        {slug === 'stroop-test' && (
          <g textAnchor="middle" fontWeight="800" fontSize="19" fontFamily="Inter, sans-serif">
            <rect x="28" y="22" width="56" height="32" rx="10" fill="rgba(59,130,246,0.14)" stroke="rgba(59,130,246,0.35)" />
            <text x="56" y="44" fill="#3b82f6">RED</text>

            <rect x="92" y="14" width="64" height="34" rx="10" fill="rgba(236,72,153,0.14)" stroke="rgba(236,72,153,0.4)" />
            <text x="124" y="37" fill="#ec4899">BLUE</text>

            <rect x="132" y="54" width="76" height="32" rx="10" fill="rgba(34,197,94,0.14)" stroke="rgba(34,197,94,0.35)" />
            <text x="170" y="76" fill="#22c55e">GREEN</text>

            <rect x="44" y="58" width="78" height="28" rx="9" fill="rgba(234,179,8,0.12)" stroke="rgba(234,179,8,0.3)" />
            <text x="83" y="77" fill="#eab308" fontSize="14">YELLOW</text>
          </g>
        )}

        {slug === 'reaction-speed' && (
          <g>
            <circle cx="70" cy="50" r="28" fill="rgba(168,85,247,0.15)" stroke="#a855f7" strokeWidth="2" />
            <circle cx="120" cy="50" r="34" fill="rgba(34,197,94,0.22)" stroke="#22c55e" strokeWidth="2.5" />
            <circle cx="120" cy="50" r="14" fill="#22c55e" />
            <circle cx="172" cy="50" r="24" fill="rgba(236,72,153,0.16)" stroke="#ec4899" strokeWidth="2" />
            <circle cx="172" cy="50" r="8" fill="#ec4899" />
          </g>
        )}

        {slug === 'pattern-detective' && (
          <g>
            <circle cx="48" cy="50" r="16" fill="#a855f7" opacity="0.9" />
            <polygon points="104,32 122,66 86,66" fill="#3b82f6" opacity="0.9" />
            <rect x="138" y="34" width="32" height="32" rx="7" fill="#ec4899" opacity="0.9" />
            <rect
              x="184"
              y="34"
              width="32"
              height="32"
              rx="7"
              fill="rgba(255,255,255,0.04)"
              stroke="#22c55e"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text x="200" y="56" textAnchor="middle" fill="#22c55e" fontSize="18" fontWeight="800">
              ?
            </text>
          </g>
        )}

        {slug === 'working-memory' && (
          <g>
            <rect x="34" y="22" width="46" height="56" rx="11" fill="rgba(168,85,247,0.16)" stroke="#a855f7" strokeWidth="1.5" />
            <text x="57" y="58" textAnchor="middle" fill="#e9d5ff" fontSize="24">◆</text>

            <rect x="97" y="16" width="46" height="64" rx="11" fill="rgba(236,72,153,0.2)" stroke="#ec4899" strokeWidth="1.8" />
            <text x="120" y="56" textAnchor="middle" fill="#fbcfe8" fontSize="26">★</text>

            <rect x="160" y="22" width="46" height="56" rx="11" fill="rgba(59,130,246,0.16)" stroke="#3b82f6" strokeWidth="1.5" />
            <text x="183" y="58" textAnchor="middle" fill="#bfdbfe" fontSize="24">●</text>
          </g>
        )}

        {slug === 'spatial-rotation' && (
          <g>
            {/* Left L-shape */}
            <g transform="translate(46, 24)" fill="#3b82f6">
              <rect x="0" y="0" width="16" height="16" rx="4" />
              <rect x="0" y="18" width="16" height="16" rx="4" />
              <rect x="0" y="36" width="16" height="16" rx="4" />
              <rect x="18" y="36" width="16" height="16" rx="4" />
            </g>

            {/* Curved rotation arrow */}
            <path
              d="M 104 38 C 116 24, 132 24, 142 38"
              fill="none"
              stroke="#ec4899"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon points="145,42 135,38 143,31" fill="#ec4899" />

            {/* Rotated L-shape */}
            <g transform="translate(154, 34)" fill={`url(#grad-${slug})`}>
              <rect x="0" y="0" width="16" height="16" rx="4" />
              <rect x="18" y="0" width="16" height="16" rx="4" />
              <rect x="36" y="0" width="16" height="16" rx="4" />
              <rect x="0" y="18" width="16" height="16" rx="4" />
            </g>
          </g>
        )}

        {slug === 'number-challenge' && (
          <g textAnchor="middle" fontWeight="800" fontFamily="Inter, sans-serif">
            <rect x="24" y="26" width="40" height="48" rx="12" fill="rgba(168,85,247,0.18)" stroke="#a855f7" strokeWidth="1.5" />
            <text x="44" y="57" fill="#f3e8ff" fontSize="22">7</text>

            <text x="78" y="56" fill="#ec4899" fontSize="22">+</text>

            <rect x="92" y="26" width="40" height="48" rx="12" fill="rgba(59,130,246,0.18)" stroke="#3b82f6" strokeWidth="1.5" />
            <text x="112" y="57" fill="#dbeafe" fontSize="22">5</text>

            <text x="148" y="56" fill="#94a3b8" fontSize="22">=</text>

            <rect x="164" y="26" width="52" height="48" rx="12" fill="rgba(34,197,94,0.18)" stroke="#22c55e" strokeWidth="1.5" />
            <text x="190" y="57" fill="#dcfce7" fontSize="22">12</text>
          </g>
        )}

        {slug === 'logic-maze' && (
          <g transform="translate(72, 10)">
            <rect x="0" y="0" width="96" height="80" rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
            {/* Maze walls */}
            <line x1="32" y1="0" x2="32" y2="52" stroke="rgba(148,163,184,0.45)" strokeWidth="4" strokeLinecap="round" />
            <line x1="64" y1="28" x2="64" y2="80" stroke="rgba(148,163,184,0.45)" strokeWidth="4" strokeLinecap="round" />
            {/* Path */}
            <path
              d="M 16 18 L 16 64 L 48 64 L 48 16 L 80 16 L 80 62"
              fill="none"
              stroke={`url(#grad-${slug})`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Start & Goal */}
            <circle cx="16" cy="18" r="6" fill="#a855f7" />
            <rect x="73" y="56" width="14" height="14" rx="4" fill="#22c55e" />
          </g>
        )}
      </svg>
    </div>
  );
}
