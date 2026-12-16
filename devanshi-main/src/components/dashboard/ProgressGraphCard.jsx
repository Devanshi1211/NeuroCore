import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GAME_CATALOG, computeDashboardThinkingSkills } from '../../services/cognitiveService';
import SkillRadarChart from './SkillRadarChart';

const TIME_FILTERS = ['Week', 'Month', 'All Time'];
const SOURCE_TABS = [
  { key: 'assessments', label: 'Assessments' },
  { key: 'games', label: 'Brain Games' },
];

function isWithinRange(isoDate, range) {
  if (range === 'All Time') return true;
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return false;
  const days = range === 'Week' ? 7 : 30;
  return Date.now() - ts <= days * 24 * 60 * 60 * 1000;
}

function formatAxisLabel(isoDate, showTime) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  if (showTime) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

function formatFullTimestamp(isoDate) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function gameTitle(slug) {
  return GAME_CATALOG.find((g) => g.slug === slug)?.name || slug;
}

export default function ProgressGraphCard({
  assessments = [],
  games = [],
  precomputedAllTimeGameDomains = null,
  isLoaded,
}) {
  const [timeRange, setTimeRange] = useState('All Time');
  const [sourceMode, setSourceMode] = useState('assessments'); // 'assessments' | 'games'
  const [selectedIndex, setSelectedIndex] = useState(null);

  const filteredAssessments = useMemo(
    () =>
      assessments
        .filter((a) => isWithinRange(a.completed_at, timeRange))
        .sort(
          (a, b) =>
            new Date(a.completed_at) - new Date(b.completed_at) ||
            (Number(a.id) || 0) - (Number(b.id) || 0)
        ),
    [assessments, timeRange]
  );

  const filteredGames = useMemo(
    () =>
      games
        .filter((g) => isWithinRange(g.played_at, timeRange))
        .sort(
          (a, b) =>
            new Date(a.played_at) - new Date(b.played_at) ||
            (Number(a.id) || 0) - (Number(b.id) || 0)
        ),
    [games, timeRange]
  );

  // Strictly separate Assessments from Brain Games — never mix them on the same line
  const points = useMemo(() => {
    const raw =
      sourceMode === 'assessments'
        ? filteredAssessments.map((a, idx) => ({
            idx: idx + 1,
            isoDate: a.completed_at,
            fullDate: formatFullTimestamp(a.completed_at),
            label: 'Thinking Skills Test',
            score: Number(a.summary?.cognitive_performance_score ?? 0),
          }))
        : filteredGames.map((g, idx) => ({
            idx: idx + 1,
            isoDate: g.played_at,
            fullDate: formatFullTimestamp(g.played_at),
            label: gameTitle(g.game_slug),
            score: Math.round(Number(g.score ?? 0)),
          }));

    const sliced = raw.slice(-12);
    const uniqueDays = new Set(sliced.map((p) => new Date(p.isoDate).toDateString()));
    const sameDayOnly = uniqueDays.size <= 1;

    return sliced.map((p) => ({
      ...p,
      axisLabel: formatAxisLabel(p.isoDate, sameDayOnly),
    }));
  }, [sourceMode, filteredAssessments, filteredGames]);

  // Uses the EXACT same scoring function as Your Thinking Skills above
  const skillBars = useMemo(
    () =>
      computeDashboardThinkingSkills({
        assessments: filteredAssessments,
        games: filteredGames,
        precomputedGameDomains: timeRange === 'All Time' ? precomputedAllTimeGameDomains : null,
      }),
    [filteredAssessments, filteredGames, timeRange, precomputedAllTimeGameDomains]
  );

  const activeIdx =
    selectedIndex !== null && selectedIndex < points.length
      ? selectedIndex
      : points.length > 0
      ? points.length - 1
      : null;

  // Accurate difference between the latest result and the immediately preceding result
  const delta =
    points.length >= 2
      ? Number((points[points.length - 1].score - points[points.length - 2].score).toFixed(1))
      : null;

  const renderInteractiveSVG = () => {
    const w = 640;
    const h = 210;
    const padLeft = 42;
    const padRight = 24;
    const padTop = 22;
    const padBottom = 34;
    const plotW = w - padLeft - padRight;
    const plotH = h - padTop - padBottom;

    const coords = points.map((pt, i) => {
      const x = padLeft + (i / Math.max(points.length - 1, 1)) * plotW;
      const y = padTop + plotH - (Math.min(100, Math.max(0, pt.score)) / 100) * plotH;
      return { x, y, ...pt };
    });

    const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotH} L ${coords[0].x} ${padTop + plotH} Z`;
    const yTicks = [0, 25, 50, 75, 100];

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', maxHeight: 230, overflow: 'visible' }}>
        <defs>
          <linearGradient id="dash-prog-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="dash-prog-area" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(168, 85, 247, 0.28)" />
            <stop offset="100%" stopColor="rgba(236, 72, 153, 0.0)" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={w - padRight}
                y2={y}
                stroke={tick === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)'}
                strokeDasharray={tick === 0 ? undefined : '4 4'}
              />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" fill="#64748b" fontSize="11">
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#dash-prog-area)" />

        <motion.path
          key={`${sourceMode}-${timeRange}-${points.length}`}
          d={linePath}
          fill="none"
          stroke="url(#dash-prog-line)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />

        {coords.map((p, idx) => {
          const isActive = activeIdx === idx;
          return (
            <g
              key={idx}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setSelectedIndex(idx)}
              onClick={() => setSelectedIndex(idx)}
            >
              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 6.5 : 4.5}
                fill={isActive ? '#fff' : '#ec4899'}
                stroke={isActive ? '#ec4899' : '#fff'}
                strokeWidth={isActive ? 3 : 1.5}
              />
              <text x={p.x} y={padTop + plotH + 18} textAnchor="middle" fill="#64748b" fontSize="10.5">
                {p.axisLabel}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className={`report-card-glow ${isLoaded ? 'active' : ''}`}>
      <div className="rep-card">
        <div className="rep-card-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="rep-card-label">Your Progress</span>
            <p style={{ color: '#94a3b8', fontSize: '0.88rem', marginTop: '0.3rem' }}>
              See how your performance changes over time.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <div className="minimal-filter-pills">
              {SOURCE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`minimal-filter-pill ${sourceMode === tab.key ? 'active' : ''}`}
                  onClick={() => {
                    setSourceMode(tab.key);
                    setSelectedIndex(null);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="minimal-filter-pills">
              {TIME_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`minimal-filter-pill ${timeRange === f ? 'active' : ''}`}
                  onClick={() => {
                    setTimeRange(f);
                    setSelectedIndex(null);
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {points.length < 2 ? (
          <div className="minimal-empty-progress">
            <p style={{ color: '#cbd5e1', fontSize: '0.92rem', marginBottom: '0.75rem' }}>
              {sourceMode === 'assessments'
                ? 'Complete more assessments to see your progress graph.'
                : 'Play at least 2 brain games in this time range to see your game progress graph.'}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/iq-assessment" className="btn btn-primary" style={{ padding: '0.5rem 1.1rem', fontSize: '0.88rem' }}>
                Take Assessment
              </Link>
              <Link to="/brain-games" className="btn btn-secondary" style={{ padding: '0.5rem 1.1rem', fontSize: '0.88rem' }}>
                Play Brain Games
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <span style={{ color: '#cbd5e1', fontSize: '0.85rem', fontWeight: 600 }}>
                {sourceMode === 'assessments'
                  ? 'Assessment Score History'
                  : 'Brain Games Score History (Separate from Assessments)'}
                {delta !== null && (
                  <span style={{ color: delta >= 0 ? '#22c55e' : '#eab308', marginLeft: '0.6rem' }}>
                    (vs previous: {delta > 0 ? `+${delta}` : delta} pts)
                  </span>
                )}
              </span>

              {activeIdx !== null && points[activeIdx] && (
                <span className="minimal-point-pill">
                  {points[activeIdx].label} • {points[activeIdx].fullDate}:{' '}
                  <strong style={{ color: '#fff' }}>{points[activeIdx].score}/100</strong>
                </span>
              )}
            </div>

            {renderInteractiveSVG()}
          </div>
        )}

        {/* Interactive Radar Chart (Uses identical scoring rule as Your Thinking Skills) */}
        <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <span className="field-lbl" style={{ display: 'block', marginBottom: '0.75rem' }}>
            Track Your Skills ({timeRange})
          </span>
          <SkillRadarChart skills={skillBars} timeRange={timeRange} />
        </div>
      </div>
    </div>
  );
}
