import { useState, useEffect } from 'react';
import './BrainAnalysisPanel.css';

export default function BrainAnalysisPanel({ data }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 300);
    return () => clearTimeout(timer);
  }, []);

  // SVG circle props for confidence ring
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = animated
    ? circumference - (data.confidence / 100) * circumference
    : circumference;

  return (
    <div className="brain-analysis-panel">

      {/* Top Row: State + Confidence */}
      <div className="ba-top-row">

        {/* Current State Card */}
        <div className="ba-card ba-state-card">
          <div className="ba-card-header">
            <span className="ba-card-label">Current State</span>
            <div className="ba-live-dot"></div>
          </div>
          <div className="ba-state-value">{data.currentState}</div>
          <p className="ba-state-hint">Dominant brainwave pattern detected</p>
        </div>

        {/* Confidence Ring Card */}
        <div className="ba-card ba-confidence-card">
          <div className="ba-card-header">
            <span className="ba-card-label">Confidence</span>
          </div>
          <div className="ba-confidence-ring-wrapper">
            <svg className="ba-confidence-svg" viewBox="0 0 140 140">
              {/* Track */}
              <circle
                cx="70" cy="70" r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="10"
              />
              {/* Fill */}
              <circle
                cx="70" cy="70" r={radius}
                fill="none"
                stroke="#22c55e"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="ba-confidence-circle"
                transform="rotate(-90 70 70)"
              />
            </svg>
            <div className="ba-confidence-text">
              <span className="ba-confidence-value">{data.confidence}%</span>
              <span className="ba-confidence-subtext">Accuracy</span>
            </div>
          </div>
        </div>

        {/* Metrics Card */}
        <div className="ba-card ba-metrics-card">
          <div className="ba-card-header">
            <span className="ba-card-label">Cognitive Metrics</span>
          </div>

          <div className="ba-metric">
            <div className="ba-metric-top">
              <span className="ba-metric-name">Focus</span>
              <span className="ba-metric-value" style={{ color: '#3b82f6' }}>{data.focus}%</span>
            </div>
            <div className="ba-bar-track">
              <div
                className="ba-bar-fill"
                style={{
                  width: animated ? `${data.focus}%` : '0%',
                  background: 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                }}
              ></div>
            </div>
          </div>

          <div className="ba-metric">
            <div className="ba-metric-top">
              <span className="ba-metric-name">Stress</span>
              <span className="ba-metric-value" style={{ color: '#ef4444' }}>{data.stress}%</span>
            </div>
            <div className="ba-bar-track">
              <div
                className="ba-bar-fill"
                style={{
                  width: animated ? `${data.stress}%` : '0%',
                  background: 'linear-gradient(90deg, #ef4444, #f87171)',
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Brainwave Distribution */}
      <div className="ba-card ba-distribution-card">
        <div className="ba-card-header">
          <span className="ba-card-label">Brainwave Distribution</span>
          <div className="ba-prediction-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>AI Prediction Completed</span>
          </div>
        </div>

        <div className="ba-distribution-bars">
          {data.brainwaves.map((wave) => (
            <div className="ba-dist-row" key={wave.name}>
              <span className="ba-dist-name">{wave.name}</span>
              <div className="ba-dist-track">
                <div
                  className="ba-dist-fill"
                  style={{
                    width: animated ? `${wave.value}%` : '0%',
                    background: wave.color,
                    boxShadow: `0 0 12px ${wave.color}50`,
                  }}
                ></div>
              </div>
              <span className="ba-dist-value" style={{ color: wave.color }}>{wave.value}%</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
