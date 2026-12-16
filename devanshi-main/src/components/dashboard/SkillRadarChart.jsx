import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const LEVELS = [20, 40, 60, 80, 100];

// Order around diamond: Top (Memory), Right (Attention), Bottom (Logical Thinking), Left (Problem Solving)
const AXIS_CONFIG = [
  { key: 'Memory', angleDeg: -90, dx: 0, dy: -22, anchor: 'middle' },
  { key: 'Attention', angleDeg: 0, dx: 18, dy: -4, anchor: 'start' },
  { key: 'Logical Thinking', angleDeg: 90, dx: 0, dy: 24, anchor: 'middle' },
  { key: 'Problem Solving', angleDeg: 180, dx: -18, dy: -4, anchor: 'end' },
];

function polarToXY(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export default function SkillRadarChart({ skills = [], timeRange = 'All Time' }) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const skillMap = Object.fromEntries(skills.map((s) => [s.label, s.score]));
  const hasAnyData = skills.some((s) => typeof s.score === 'number' && !Number.isNaN(s.score));

  if (!hasAnyData) {
    return (
      <div className="minimal-empty-progress">
        <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
          No skill scores recorded for {timeRange} yet. Complete an assessment or play Brain Games to see your skill radar.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/iq-assessment" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}>
            Take Assessment
          </Link>
          <Link to="/brain-games" className="btn btn-secondary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}>
            Play Brain Games
          </Link>
        </div>
      </div>
    );
  }

  const w = 520;
  const h = 340;
  const cx = w / 2;
  const cy = h / 2;
  const maxR = 105;

  const dataPoints = AXIS_CONFIG.map((axis) => {
    const raw = skillMap[axis.key];
    const clamped = typeof raw === 'number' ? Math.max(0, Math.min(100, raw)) : 0;
    const pt = polarToXY(cx, cy, (clamped / 100) * maxR, axis.angleDeg);
    const outer = polarToXY(cx, cy, maxR, axis.angleDeg);
    return {
      ...axis,
      score: typeof raw === 'number' ? clamped : null,
      x: pt.x,
      y: pt.y,
      outerX: outer.x,
      outerY: outer.y,
    };
  });

  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const activeSkill =
    dataPoints.find((d) => d.key === hoveredKey) ||
    dataPoints.find((d) => d.score !== null) ||
    dataPoints[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
      {activeSkill && (
        <div className="minimal-point-pill" style={{ alignSelf: 'flex-end' }}>
          {activeSkill.key}:{' '}
          <strong style={{ color: '#fff' }}>
            {activeSkill.score !== null ? `${activeSkill.score}/100` : 'No data'}
          </strong>
        </div>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: '100%', maxWidth: 520, height: 'auto', overflow: 'visible' }}
        role="img"
        aria-label="Radar chart of Memory, Attention, Logical Thinking, and Problem Solving"
      >
        <defs>
          <linearGradient id="radar-fill-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(168, 85, 247, 0.42)" />
            <stop offset="100%" stopColor="rgba(236, 72, 153, 0.30)" />
          </linearGradient>
          <linearGradient id="radar-stroke-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>

        {/* 5 Concentric Subtle Grid Polygons */}
        {LEVELS.map((lvl) => {
          const r = (lvl / 100) * maxR;
          const ringPts = AXIS_CONFIG.map((a) => {
            const p = polarToXY(cx, cy, r, a.angleDeg);
            return `${p.x},${p.y}`;
          }).join(' ');
          return (
            <g key={lvl}>
              <polygon
                points={ringPts}
                fill="none"
                stroke={lvl === 100 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)'}
                strokeWidth="1"
              />
              {lvl !== 100 && (
                <text
                  x={cx + 5}
                  y={cy - r + 4}
                  fill="#475569"
                  fontSize="9.5"
                >
                  {lvl}
                </text>
              )}
            </g>
          );
        })}

        {/* Axis Spokes */}
        {dataPoints.map((axis) => (
          <line
            key={axis.key}
            x1={cx}
            y1={cy}
            x2={axis.outerX}
            y2={axis.outerY}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        ))}

        {/* Animated Purple-Pink Radar Area */}
        <motion.polygon
          key={`${timeRange}-${polygonPoints}`}
          points={polygonPoints}
          fill="url(#radar-fill-grad)"
          stroke="url(#radar-stroke-grad)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          initial={{ scale: 0.25, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />

        {/* Interactive Vertices + Skill Labels & Scores */}
        {dataPoints.map((p) => {
          const isActive = activeSkill?.key === p.key;
          const labelX = p.outerX + p.dx;
          const labelY = p.outerY + p.dy;
          return (
            <g
              key={p.key}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredKey(p.key)}
              onClick={() => setHoveredKey(p.key)}
            >
              {p.score !== null && (
                <>
                  <circle cx={p.x} cy={p.y} r="15" fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isActive ? 6.5 : 4.5}
                    fill={isActive ? '#fff' : '#ec4899'}
                    stroke={isActive ? '#ec4899' : '#fff'}
                    strokeWidth={isActive ? 3 : 1.5}
                  />
                </>
              )}

              <text
                x={labelX}
                y={labelY}
                textAnchor={p.anchor}
                fill={isActive ? '#fff' : '#e2e8f0'}
                fontSize="12.5"
                fontWeight="700"
              >
                {p.key}
              </text>
              <text
                x={labelX}
                y={labelY + 16}
                textAnchor={p.anchor}
                fill={p.score !== null ? '#c084fc' : '#64748b'}
                fontSize="11.5"
                fontWeight="600"
              >
                {p.score !== null ? `${p.score}/100` : 'No data'}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
