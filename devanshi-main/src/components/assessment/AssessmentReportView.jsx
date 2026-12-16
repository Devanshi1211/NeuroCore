import { Link } from 'react-router-dom';
import {
  ASSESSMENT_DOMAINS,
  DOMAIN_PLAIN_INFO,
  IQ_SCORE_RANGES,
  PERFORMANCE_LABELS,
  classifyPerformanceLabel,
  classifyStandardizedIQ,
} from '../../services/cognitiveAssessmentEngine';

function buildDynamicFinalSummary(domains) {
  const entries = Object.values(domains || {}).filter((d) => typeof d?.score === 'number');
  if (entries.length === 0) {
    return 'Your assessment results could not be summarized because no scored domain data was found.';
  }
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  const top = sorted.slice(0, 2).map((d) => d.domain);
  const practice = sorted.slice(-2).reverse().filter((d) => !top.includes(d.domain)).map((d) => d.domain);

  const topText =
    top.length === 2 ? `${top[0]} and ${top[1]}` : top[0];
  const practiceText =
    practice.length === 2
      ? `${practice[0]} and ${practice[1]} may benefit from further practice.`
      : practice.length === 1
      ? `${practice[0]} may benefit from further practice.`
      : 'Continuing steady practice across all domains can help keep your skills sharp.';

  return (
    `Your assessment shows your performance across different thinking activities. ` +
    `You performed particularly well in ${topText}. ${practiceText} ` +
    `These results describe your performance in this assessment and do not determine your overall intelligence.`
  );
}

export default function AssessmentReportView({
  report,
  iqStatus,
  validationStatus,
  history = [],
  onRetake,
}) {
  if (!report) return null;
  const s = report.summary || {};
  const domains = report.domain_scores || {};
  const ai = report.ai_insights || {};

  const officialResult = iqStatus?.latest_result || null;
  const officialBand = officialResult ? classifyStandardizedIQ(officialResult.iq_score) : null;
  const perfBand = classifyPerformanceLabel(s.cognitive_performance_score);
  const finalSummaryText = buildDynamicFinalSummary(domains);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* 1. Official IQ Score & Easy-to-Understand Classification Table */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">1. Your IQ Score</span>
            <span
              className="rep-system-badge"
              style={{
                color: officialResult ? '#22c55e' : '#eab308',
                borderColor: officialResult ? 'rgba(34,197,94,0.35)' : 'rgba(234,179,8,0.35)',
                background: officialResult ? 'rgba(34,197,94,0.1)' : 'rgba(234,179,8,0.1)',
              }}
            >
              {officialResult ? `${officialResult.iq_score} • ${officialResult.classification || officialBand?.label}` : 'Official IQ Score: Not Available'}
            </span>
          </div>

          {officialResult ? (
            <div className="summary-fields-grid" style={{ marginBottom: '1.25rem' }}>
              <div className="summary-field">
                <span className="field-lbl">Official IQ Score</span>
                <span className="field-val text-green">{officialResult.iq_score}</span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">IQ Level</span>
                <span className="field-val" style={{ fontSize: '1.05rem' }}>
                  {officialResult.classification || officialBand?.label}
                </span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Simple Meaning</span>
                <span className="field-val" style={{ fontSize: '0.92rem', color: '#cbd5e1' }}>
                  {officialBand?.meaning || 'Within standardized reference range'}
                </span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Test Name & Version</span>
                <span className="field-val" style={{ fontSize: '0.95rem' }}>
                  {officialResult.test_name} ({officialResult.test_version})
                </span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Confidence Interval</span>
                <span className="field-val">{officialResult.confidence_interval || 'N/A'}</span>
              </div>
              <div className="summary-field">
                <span className="field-lbl">Age Norm Group</span>
                <span className="field-val" style={{ fontSize: '0.95rem' }}>
                  {officialResult.norm_group || officialResult.age_group}
                </span>
              </div>
            </div>
          ) : (
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ color: '#eab308', fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                Official IQ Score: Not Available
              </h3>
              <p style={{ color: '#cbd5e1', lineHeight: 1.6 }}>
                An official IQ score is only shown when you complete an authorized standardized IQ test.
                NeuroTrace never turns your practice activity score ({s.cognitive_performance_score}/100) into an IQ number.
              </p>
            </div>
          )}

          {/* Plain-English Guide to the IQ Section */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div className="summary-field" style={{ padding: '0.95rem 1rem' }}>
              <span className="field-lbl">What does this section measure?</span>
              <span style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>
                How a person's general reasoning compares with others in the same age group on an official test.
              </span>
            </div>
            <div className="summary-field" style={{ padding: '0.95rem 1rem' }}>
              <span className="field-lbl">What do high vs. low scores indicate?</span>
              <span style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>
                Higher scores mean stronger performance on standardized tasks compared with peers; lower scores highlight where extra support may help.
              </span>
            </div>
            <div className="summary-field" style={{ padding: '0.95rem 1rem' }}>
              <span className="field-lbl">Why is this section important?</span>
              <span style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>
                Keeping official IQ separate from experimental activities prevents misleading or inaccurate claims about your intelligence.
              </span>
            </div>
          </div>

          {/* 7 IQ Classification Ranges Table */}
          <div className="history-table-wrap">
            <table className="neuro-table">
              <thead>
                <tr>
                  <th>IQ Score</th>
                  <th>IQ Level</th>
                  <th>Simple Meaning</th>
                </tr>
              </thead>
              <tbody>
                {IQ_SCORE_RANGES.map((band) => {
                  const isActive = officialBand?.label === band.label;
                  return (
                    <tr
                      key={band.label}
                      style={isActive ? { background: 'rgba(34,197,94,0.12)' } : undefined}
                    >
                      <td style={{ fontWeight: 700, color: isActive ? '#86efac' : '#f1f5f9' }}>{band.range}</td>
                      <td style={{ fontWeight: 600, color: isActive ? '#86efac' : '#cbd5e1' }}>{band.label}</td>
                      <td style={{ color: '#94a3b8' }}>{band.meaning}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.75rem' }}>
            These IQ levels apply only to authorized standardized IQ tests—never to NeuroTrace's experimental Cognitive Performance score.
          </p>
        </div>
      </div>

      {/* 2. Overall Cognitive Performance (NeuroTrace Activities) + 3. AI Cognitive Analysis */}
      <div className="report-main-grid">
        <div className="report-col-left">
          <div className="report-card-glow active">
            <div className="rep-card">
              <div className="rep-card-header">
                <span className="rep-card-label">2. Your Results</span>
                <span
                  className="rep-system-badge"
                  style={{ color: perfBand.color, borderColor: `${perfBand.color}55`, background: `${perfBand.color}18` }}
                >
                  {perfBand.label}
                </span>
              </div>

              <p style={{ color: '#cbd5e1', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                <strong>What does this score mean?</strong> Your score of{' '}
                <strong style={{ color: '#fff' }}>{s.cognitive_performance_score} out of 100</strong> ({perfBand.label})
                shows how accurately and steadily you solved today's NeuroTrace tasks using the {report.age_group} pathway.
                A higher score means you answered more questions right at a steady pace; a lower score simply means some question types need more practice.
              </p>

              {/* 7 Overall Metrics with 1-Sentence Plain Explanations */}
              <div className="summary-fields-grid" style={{ marginBottom: '1.25rem' }}>
                <div className="summary-field">
                  <span className="field-lbl">Your Performance</span>
                  <span className="field-val highlight-state-text">{s.cognitive_performance_score} / 100</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Your overall score across all 8 thinking areas.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Total Questions</span>
                  <span className="field-val">{s.total_questions}</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Number of questions in this test.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Accuracy Percentage</span>
                  <span className="field-val text-green">{s.accuracy_pct}%</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    The share of questions you answered right out of all questions.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Correct Answers</span>
                  <span className="field-val text-green">{s.correct_answers}</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Total number of questions you solved correctly.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Incorrect Answers</span>
                  <span className="field-val text-red">{s.incorrect_answers}</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Number of answered questions that were not right.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Unanswered Questions</span>
                  <span className="field-val">{s.unanswered_questions}</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Questions you skipped or did not finish before submitting.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Average Response Time</span>
                  <span className="field-val text-blue">{(s.avg_response_time_ms / 1000).toFixed(2)} s</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Average time in seconds you took to answer each question.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Performance Consistency</span>
                  <span className="field-val">{s.consistency_score}%</span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    How steady your response pace stayed from one question to the next.
                  </span>
                </div>
                <div className="summary-field">
                  <span className="field-lbl">Assessment Details</span>
                  <span className="field-val" style={{ fontSize: '0.88rem' }}>
                    {report.assessment_name} (v{report.assessment_version})
                  </span>
                  <span style={{ color: '#94a3b8', fontSize: '0.78rem', lineHeight: 1.4 }}>
                    Completed on {new Date(report.completed_at).toLocaleDateString()}.
                  </span>
                </div>
              </div>

              {/* Simple Performance Label Legend */}
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 14,
                  padding: '0.9rem 1.1rem',
                }}
              >
                <span className="field-lbl" style={{ display: 'block', marginBottom: '0.5rem' }}>
                  NeuroTrace Performance Labels (Experimental — NOT IQ Levels)
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                  {PERFORMANCE_LABELS.map((band) => {
                    const active = perfBand.label === band.label;
                    return (
                      <span
                        key={band.label}
                        style={{
                          fontSize: '0.78rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: 8,
                          background: active ? `${band.color}22` : 'rgba(255,255,255,0.03)',
                          border: active ? `1px solid ${band.color}` : '1px solid rgba(255,255,255,0.08)',
                          color: active ? '#fff' : '#94a3b8',
                        }}
                      >
                        <strong>{band.range}:</strong> {band.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 8 Cognitive Domains in Everyday Language */}
          <div className="report-card-glow active">
            <div className="rep-card">
              <div className="rep-card-header">
                <span className="rep-card-label">8 Cognitive Domains Explained</span>
                <span className="rep-system-badge">{s.total_questions} QUESTIONS</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                {ASSESSMENT_DOMAINS.map((dom) => {
                  const d = domains[dom];
                  const info = DOMAIN_PLAIN_INFO[dom] || {};
                  const domBand = d ? classifyPerformanceLabel(d.score) : null;
                  const perfDesc = !d
                    ? 'No questions recorded for this domain.'
                    : d.score >= 60
                    ? info.highMeaning
                    : info.lowMeaning;

                  return (
                    <div key={dom} className="summary-field" style={{ gap: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1rem' }}>{dom}</span>
                        {domBand && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '0.2rem 0.5rem',
                              borderRadius: 6,
                              color: domBand.color,
                              background: `${domBand.color}18`,
                              border: `1px solid ${domBand.color}40`,
                            }}
                          >
                            {domBand.label}
                          </span>
                        )}
                      </div>

                      <div className="region-bar-lbls" style={{ marginTop: '0.15rem' }}>
                        <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>
                          Score: <strong>{d ? `${d.score}/100` : '—'}</strong>
                        </span>
                        <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
                          Correct: {d ? `${d.correct} / ${d.total}` : '0 / 0'}
                        </span>
                      </div>

                      <div className="region-track">
                        <div className="region-fill fill-blue" style={{ width: `${d ? d.score : 0}%` }}></div>
                      </div>

                      <p style={{ color: '#cbd5e1', fontSize: '0.82rem', lineHeight: 1.45, marginTop: '0.25rem' }}>
                        {info.simpleExplanation}
                      </p>
                      <p style={{ color: '#94a3b8', fontSize: '0.79rem', lineHeight: 1.45 }}>
                        <strong>Your result:</strong> {perfDesc}
                      </p>
                      <p style={{ color: '#64748b', fontSize: '0.78rem', lineHeight: 1.45 }}>
                        <strong>Why it matters:</strong> {info.importance}
                      </p>
                      <p style={{ color: '#a855f7', fontSize: '0.78rem', lineHeight: 1.4 }}>
                        <strong>Suggested practice:</strong> {info.practiceActivity}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 3. AI Cognitive Analysis + Validation Notice */}
        <div className="report-col-right">
          <div className="report-card-glow active">
            <div className="rep-card sidebar-card">
              <h3 className="sidebar-card-title">Your Insights</h3>
              <p className="sidebar-desc">{ai.interpretation}</p>
              {ai.trend && (
                <div className="stat-row-item">
                  <span className="stat-lbl">Progress Trend</span>
                  <span className="stat-val">{ai.trend}</span>
                </div>
              )}
              <div>
                <span className="bullet-lbl">Your Strengths</span>
                {(report.strengths || []).map((st, idx) => (
                  <p key={idx} style={{ color: '#22c55e', fontSize: '0.85rem', marginTop: '0.3rem' }}>• {st}</p>
                ))}
              </div>
              <div>
                <span className="bullet-lbl">What You Can Practise</span>
                {(report.practice_areas || []).map((pa, idx) => (
                  <p key={idx} style={{ color: '#eab308', fontSize: '0.85rem', marginTop: '0.3rem' }}>• {pa}</p>
                ))}
                <p style={{ color: '#64748b', fontSize: '0.76rem', marginTop: '0.4rem' }}>
                  A lower score simply shows where extra practice may feel helpful—it never means low intelligence.
                </p>
              </div>
            </div>
          </div>

          <div className="report-card-glow active">
            <div className="rep-card sidebar-card">
              <h3 className="sidebar-card-title">Suggestions for You</h3>
              <p className="sidebar-desc">
                These activities help you get familiar with different question styles. Practicing games does not claim to raise your IQ.
              </p>
              <ul className="sidebar-recs-list">
                {(report.recommendations || []).map((r, i) => (
                  <li key={i} className="sidebar-rec-item">
                    <span className="rec-bullet-dot"></span>
                    <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{r.reason}</p>
                  </li>
                ))}
              </ul>
              <Link to="/brain-games" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                Practice in Brain Games
              </Link>
            </div>
          </div>

          <div className="report-card-glow active">
            <div className="rep-card sidebar-card">
              <h3 className="sidebar-card-title">Experimental & Privacy Notice</h3>
              <span
                className="rep-system-badge"
                style={{ alignSelf: 'flex-start', color: '#eab308', borderColor: 'rgba(234,179,8,0.35)', background: 'rgba(234,179,8,0.1)' }}
              >
                {validationStatus?.validation_stage || 'Experimental Assessment'}
              </span>
              <p className="sidebar-desc">
                This NeuroTrace assessment is experimental and has not yet completed independent scientific validation.
                It does not provide medical, clinical, or psychological diagnoses.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Simple Final Summary (Generated Dynamically from Real Results) */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Simple Final Summary</span>
            <span className="rep-system-badge">{perfBand.label}</span>
          </div>
          <p style={{ color: '#f1f5f9', fontSize: '1.02rem', lineHeight: 1.7 }}>
            {finalSummaryText}
          </p>
        </div>
      </div>

      {/* Assessment History Comparison */}
      <div className="report-card-glow active">
        <div className="rep-card">
          <div className="rep-card-header">
            <span className="rep-card-label">Your Previous Results</span>
            <button type="button" className="cta-button" onClick={onRetake}>
              Start New Assessment
            </button>
          </div>
          {history.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>This is your first recorded cognitive assessment.</p>
          ) : (
            <div className="history-table-wrap">
              <table className="neuro-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Pathway</th>
                    <th>Cognitive Performance</th>
                    <th>Performance Label</th>
                    <th>Accuracy</th>
                    <th>Avg RT</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 10).map((h) => {
                    const hScore = h.summary?.cognitive_performance_score ?? 0;
                    const hLabel = classifyPerformanceLabel(hScore);
                    return (
                      <tr key={h.id}>
                        <td>{new Date(h.completed_at).toLocaleString()}</td>
                        <td>{h.age_group}</td>
                        <td className="text-green">{hScore}/100</td>
                        <td style={{ color: hLabel.color }}>{hLabel.label}</td>
                        <td>{h.summary?.accuracy_pct}%</td>
                        <td>{(h.summary?.avg_response_time_ms / 1000).toFixed(2)}s</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
