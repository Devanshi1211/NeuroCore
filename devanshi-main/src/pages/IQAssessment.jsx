import { useState, useEffect, useRef, useCallback } from 'react';
import PageHero from '../components/PageHero/PageHero';
import Container from '../components/Container/Container';
import Footer from '../components/Footer/Footer';
import AssessmentQuestionView from '../components/assessment/AssessmentQuestionView';
import AssessmentReportView from '../components/assessment/AssessmentReportView';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getStoredToken } from '../services/api';
import {
  ASSESSMENT_DOMAINS,
  PATHWAY_CONFIG,
  PRACTICE_QUESTIONS,
  ageToPathway,
  buildAssessmentQuestions,
  clearInProgressAssessment,
  fetchCognitiveAssessmentHistory,
  loadInProgressAssessment,
  saveInProgressAssessment,
  submitCognitiveAssessment,
} from '../services/cognitiveAssessmentEngine';
import './IQAssessment.css';

const AGE_GROUPS = [
  { value: 'Child (6-12)', label: 'Children: 6–12' },
  { value: 'Adolescent (13-17)', label: 'Teenagers: 13–17' },
  { value: 'Adult (18-64)', label: 'Adults: 18–64' },
  { value: 'Older Adult (65+)', label: 'Older Adults: 65+' },
];

const SIMPLE_TEST_QUALITY_CHECKS = [
  {
    title: 'Expert Review',
    text: 'Experts need to check whether the questions are suitable, fair and easy to understand.',
    status: 'Pending',
  },
  {
    title: 'Test Reliability',
    text: 'More completed assessments are needed to check whether the test gives consistent results.',
    status: 'Pending',
  },
  {
    title: 'Age Group Testing',
    text: 'The test needs to be checked separately for children, teenagers, adults and older adults.',
    status: 'Pending',
  },
];

function makeSessionKey() {
  return `assess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function IQAssessment() {
  const { user, backendOnline, updateProfile } = useAuth();
  const isAuthenticated = !user.is_local_only && Boolean(getStoredToken());

  const [stage, setStage] = useState('welcome'); // welcome | instructions | practice | active | review | report
  const [age, setAge] = useState(25);
  const [selectedAgeGroup, setSelectedAgeGroup] = useState(user.age_group || 'Adult (18-64)');
  const [parentalConsent, setParentalConsent] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [showOlderResults, setShowOlderResults] = useState(false);

  // Official IQ Provider status (strictly separate)
  const [iqStatus, setIqStatus] = useState({
    available: false,
    status_label: 'Official IQ Score: Not Available',
    message:
      'An official IQ score requires a professionally validated test. Your NeuroTrace activities show your performance in different thinking tasks.',
    latest_result: null,
  });

  // Assessment state
  const [sessionKey, setSessionKey] = useState(makeSessionKey);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [questionTimesMs, setQuestionTimesMs] = useState({});
  const [memoryRevealedIds, setMemoryRevealedIds] = useState({});
  const [remainingSec, setRemainingSec] = useState(960);
  const [submitting, setSubmitting] = useState(false);
  const [finalReport, setFinalReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [savedDraft, setSavedDraft] = useState(() => loadInProgressAssessment());

  // Practice state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceAns, setPracticeAns] = useState('');

  const questionEnterTimeRef = useRef(Date.now());
  const assessmentStartTimeRef = useRef(Date.now());
  const submittedRef = useRef(false);

  const loadHistoryAndIQ = useCallback(async () => {
    try {
      const hist = await fetchCognitiveAssessmentHistory({ isAuthenticated, backendOnline });
      setHistory(hist);
    } catch {
      // ignore
    }
    if (backendOnline && isAuthenticated) {
      try {
        const statusRes = await apiRequest('/api/iq/status');
        setIqStatus(statusRes);
      } catch {
        // keep safe default
      }
    }
  }, [backendOnline, isAuthenticated]);

  useEffect(() => {
    loadHistoryAndIQ();
  }, [loadHistoryAndIQ]);

  // Persist in-progress assessment on every change
  useEffect(() => {
    if (stage === 'active' || stage === 'review') {
      const draft = {
        sessionKey,
        age,
        selectedAgeGroup,
        parentalConsent,
        questions,
        currentIdx,
        answers,
        questionTimesMs,
        memoryRevealedIds,
        remainingSec,
        savedAt: Date.now(),
      };
      saveInProgressAssessment(draft);
      setSavedDraft(draft);
    }
  }, [stage, sessionKey, age, selectedAgeGroup, parentalConsent, questions, currentIdx, answers, questionTimesMs, memoryRevealedIds, remainingSec]);

  const recordTimeOnCurrentQuestion = useCallback(() => {
    const q = questions[currentIdx];
    if (!q) return questionTimesMs;
    const spent = Math.max(0, Date.now() - questionEnterTimeRef.current);
    const updated = {
      ...questionTimesMs,
      [q.id]: (questionTimesMs[q.id] || 0) + spent,
    };
    setQuestionTimesMs(updated);
    questionEnterTimeRef.current = Date.now();
    return updated;
  }, [questions, currentIdx, questionTimesMs]);

  const handleFinalSubmit = useCallback(
    async (timesOverride = null) => {
      if (submitting || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      const finalTimes = timesOverride || recordTimeOnCurrentQuestion();
      const totalElapsed = Math.max(1000, Date.now() - assessmentStartTimeRef.current);

      // Count each question exactly once
      const seenIds = new Set();
      const items = [];
      for (const q of questions) {
        if (seenIds.has(q.id)) continue;
        seenIds.add(q.id);
        const ans = answers[q.id] || '';
        items.push({
          question_id: q.id,
          domain: q.domain,
          difficulty: q.difficulty,
          question_type: q.question_type,
          user_answer: ans,
          expected_answer: q.expected_answer,
          is_unanswered: !ans,
          response_time_ms: finalTimes[q.id] || 0,
        });
      }

      try {
        const report = await submitCognitiveAssessment(
          {
            age: Number(age),
            age_group: selectedAgeGroup,
            parental_consent_given: Number(age) < 18 ? parentalConsent : false,
            difficulty_profile: 'Age-Tailored',
            client_session_key: sessionKey,
            total_time_ms: totalElapsed,
            items,
          },
          { isAuthenticated, backendOnline }
        );
        clearInProgressAssessment();
        setSavedDraft(null);
        setFinalReport(report);
        setStage('report');
        await loadHistoryAndIQ();
      } catch (err) {
        submittedRef.current = false;
        setSetupError(err.message || 'Could not save assessment.');
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, recordTimeOnCurrentQuestion, questions, answers, age, selectedAgeGroup, parentalConsent, sessionKey, isAuthenticated, backendOnline, loadHistoryAndIQ]
  );

  // Countdown timer during active assessment
  useEffect(() => {
    if (stage !== 'active') return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, handleFinalSubmit]);

  const handleAgeChange = (val) => {
    const num = Number(val);
    setAge(val);
    if (!Number.isNaN(num) && num >= 6 && num <= 120) {
      setSelectedAgeGroup(ageToPathway(num));
    }
  };

  const handleStartCard = () => {
    setSetupError('');
    const numAge = Number(age);
    if (Number.isNaN(numAge) || numAge < 6 || numAge > 120) {
      setSetupError('Please enter a valid age between 6 and 120.');
      return;
    }
    if (!user.consent_given) {
      setSetupError('Please tick the consent box before starting.');
      return;
    }
    if (numAge < 18 && !parentalConsent) {
      setSetupError('Parent or guardian permission is required for anyone under 18.');
      return;
    }
    setStage('instructions');
  };

  const startScoredAssessment = () => {
    submittedRef.current = false;
    setSessionKey(makeSessionKey());
    const qSet = buildAssessmentQuestions(selectedAgeGroup);
    const cfg = PATHWAY_CONFIG[selectedAgeGroup] || PATHWAY_CONFIG['Adult (18-64)'];
    setQuestions(qSet);
    setCurrentIdx(0);
    setAnswers({});
    setQuestionTimesMs({});
    setMemoryRevealedIds({});
    setRemainingSec(cfg.totalTimeLimitSec);
    questionEnterTimeRef.current = Date.now();
    assessmentStartTimeRef.current = Date.now();
    setStage('active');
  };

  const resumeSavedAssessment = () => {
    if (!savedDraft) return;
    submittedRef.current = false;
    setSessionKey(savedDraft.sessionKey || makeSessionKey());
    setAge(savedDraft.age);
    setSelectedAgeGroup(savedDraft.selectedAgeGroup);
    setParentalConsent(savedDraft.parentalConsent);
    setQuestions(savedDraft.questions);
    setCurrentIdx(savedDraft.currentIdx);
    setAnswers(savedDraft.answers);
    setQuestionTimesMs(savedDraft.questionTimesMs);
    setMemoryRevealedIds(savedDraft.memoryRevealedIds || {});
    setRemainingSec(savedDraft.remainingSec);
    questionEnterTimeRef.current = Date.now();
    assessmentStartTimeRef.current = Date.now();
    setStage('active');
  };

  const goToQuestion = (nextIdx) => {
    recordTimeOnCurrentQuestion();
    setCurrentIdx(nextIdx);
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Dynamic Question Counting
  const totalQuestionsCount = questions.length;
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const unansweredCount = totalQuestionsCount - answeredCount;
  const remainingCount = unansweredCount;
  const completionPct =
    totalQuestionsCount > 0 ? Number(((answeredCount / totalQuestionsCount) * 100).toFixed(1)) : 0;

  const unansweredIndices = questions
    .map((q, idx) => (!answers[q.id] ? idx : -1))
    .filter((idx) => idx !== -1);

  // Real comparison between latest and previous assessment
  const buildPreviousComparison = () => {
    if (history.length < 2) return null;
    const latest = history[0];
    const prev = history[1];
    const latestMem = latest?.domain_scores?.['Working Memory']?.score;
    const prevMem = prev?.domain_scores?.['Working Memory']?.score;
    if (typeof latestMem === 'number' && typeof prevMem === 'number') {
      const diff = Number((latestMem - prevMem).toFixed(1));
      if (diff > 0) {
        return {
          prevScore: prevMem,
          currScore: latestMem,
          label: 'Working Memory',
          message: `Your remembering information performance improved by ${diff} points.`,
        };
      }
      if (diff < 0) {
        return {
          prevScore: prevMem,
          currScore: latestMem,
          label: 'Working Memory',
          message: `Your remembering information score changed by ${diff} points compared to your previous test.`,
        };
      }
    }
    const sCurr = Number(latest?.summary?.cognitive_performance_score ?? 0);
    const sPrev = Number(prev?.summary?.cognitive_performance_score ?? 0);
    const overallDiff = Number((sCurr - sPrev).toFixed(1));
    return {
      prevScore: sPrev,
      currScore: sCurr,
      label: 'Overall Performance',
      message:
        overallDiff > 0
          ? `Your overall test performance improved by ${overallDiff} points.`
          : overallDiff < 0
          ? `Your overall test performance changed by ${overallDiff} points from last time.`
          : 'Your overall test performance matched your previous test.',
    };
  };

  const comparison = buildPreviousComparison();
  const visibleHistory = showOlderResults ? history : history.slice(0, 3);

  return (
    <div className="report-page iq-assessment-page">
      <PageHero
        title="Test Your Thinking Skills"
        subtitle="Answer questions to understand your memory, thinking and problem-solving skills."
        color="#3b82f6"
      />

      <section className="report-content-section">
        <Container>
          <div className="iq-assessment-stack">
          {stage === 'welcome' && (
            <>
              {/* Official IQ Score Section (Always Separate) */}
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Your IQ Score</span>
                    <span
                      className="rep-system-badge"
                      style={{
                        color: iqStatus.available ? '#22c55e' : '#eab308',
                        borderColor: iqStatus.available ? 'rgba(34,197,94,0.35)' : 'rgba(234,179,8,0.35)',
                        background: iqStatus.available ? 'rgba(34,197,94,0.1)' : 'rgba(234,179,8,0.1)',
                      }}
                    >
                      {iqStatus.latest_result ? `${iqStatus.latest_result.iq_score}` : 'Official IQ Score: Not Available'}
                    </span>
                  </div>
                  <p className="iq-body-text">
                    An official IQ score requires a professionally validated test. Your NeuroTrace activities show your
                    performance in different thinking tasks.
                  </p>
                </div>
              </div>

              {savedDraft && (
                <div className="report-card-glow active">
                  <div className="rep-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1.25rem' }}>
                    <div>
                      <span className="rep-system-badge">Saved Progress</span>
                      <p className="iq-body-text" style={{ marginTop: '0.65rem' }}>
                        You have an unfinished test ({Object.keys(savedDraft.answers || {}).length} of {savedDraft.questions?.length || 0} answered).
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                      <button type="button" className="cta-button iq-start-btn" onClick={resumeSavedAssessment}>
                        Continue Test
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          clearInProgressAssessment();
                          setSavedDraft(null);
                        }}
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Start Your Assessment Card */}
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Start Your Assessment</span>
                    <span className="rep-system-badge">8 Thinking Areas</span>
                  </div>

                  <p className="iq-body-text" style={{ marginBottom: '1.75rem' }}>
                    Answer questions about memory, numbers, patterns and problem-solving.
                  </p>

                  <div className="iq-form-grid">
                    <div>
                      <label className="iq-form-label" htmlFor="iq-age-input">
                        Your Age (6 – 120)
                      </label>
                      <input
                        id="iq-age-input"
                        type="number"
                        min={6}
                        max={120}
                        value={age}
                        onChange={(e) => handleAgeChange(e.target.value)}
                        className="iq-form-control"
                      />
                    </div>

                    <div>
                      <label className="iq-form-label" htmlFor="iq-age-group-select">
                        Age Group
                      </label>
                      <select
                        id="iq-age-group-select"
                        value={selectedAgeGroup}
                        onChange={(e) => setSelectedAgeGroup(e.target.value)}
                        className="iq-form-control"
                      >
                        {AGE_GROUPS.map((ag) => (
                          <option key={ag.value} value={ag.value} style={{ background: '#0a0a12' }}>
                            {ag.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="iq-consent-stack">
                    <label className="iq-consent-label">
                      <input
                        type="checkbox"
                        checked={Boolean(user.consent_given)}
                        onChange={(e) => updateProfile({ consent_given: e.target.checked, age_group: selectedAgeGroup })}
                      />
                      <span>I agree to save my answers and test results.</span>
                    </label>

                    {Number(age) < 18 && (
                      <label className="iq-consent-label" style={{ color: '#fde047' }}>
                        <input
                          type="checkbox"
                          checked={parentalConsent}
                          onChange={(e) => setParentalConsent(e.target.checked)}
                        />
                        <span>Parent or guardian permission is confirmed (required for ages under 18).</span>
                      </label>
                    )}
                  </div>

                  {setupError && <p style={{ color: '#ef4444', marginBottom: '1.25rem', fontSize: '0.96rem' }}>{setupError}</p>}

                  <button type="button" className="cta-button iq-start-btn" onClick={handleStartCard}>
                    Start Assessment
                  </button>
                </div>
              </div>

              {/* Simple Test Quality Check (Section 13) */}
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Test Quality Check</span>
                    <span className="rep-system-badge" style={{ color: '#eab308', borderColor: 'rgba(234,179,8,0.35)', background: 'rgba(234,179,8,0.1)' }}>
                      Pending Review
                    </span>
                  </div>
                  <div className="iq-quality-grid">
                    {SIMPLE_TEST_QUALITY_CHECKS.map((item) => (
                      <div key={item.title} className="summary-field iq-quality-card">
                        <div className="iq-quality-header">
                          <span className="iq-quality-title">{item.title}</span>
                          <span className="iq-quality-badge">{item.status}</span>
                        </div>
                        <p className="iq-quality-text">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Your Previous Results */}
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="rep-card-header">
                    <span className="rep-card-label">Your Previous Results</span>
                    <span className="rep-system-badge">{history.length} Completed</span>
                  </div>

                  {comparison && (
                    <div className="iq-comparison-banner">
                      Previous {comparison.label}: <strong>{comparison.prevScore}/100</strong> • Current:{' '}
                      <strong>{comparison.currScore}/100</strong> — {comparison.message}
                    </div>
                  )}

                  {history.length === 0 ? (
                    <p className="iq-body-text" style={{ color: '#94a3b8' }}>
                      No previous test results yet. Complete a test above to see your history.
                    </p>
                  ) : (
                    <>
                      <div className="history-table-wrap">
                        <table className="neuro-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Your Performance</th>
                              <th>Accuracy</th>
                              <th>Questions Completed</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visibleHistory.map((h) => {
                              const tot = h.summary?.total_questions || 0;
                              const unans = h.summary?.unanswered_questions || 0;
                              return (
                                <tr key={h.id}>
                                  <td>{new Date(h.completed_at).toLocaleDateString()}</td>
                                  <td className="text-green" style={{ fontWeight: 700 }}>{h.summary?.cognitive_performance_score}/100</td>
                                  <td>{h.summary?.accuracy_pct}%</td>
                                  <td>{tot - unans} / {tot}</td>
                                  <td>
                                    <button
                                      type="button"
                                      className="btn btn-secondary iq-view-report-btn"
                                      onClick={() => {
                                        setFinalReport(h);
                                        setStage('report');
                                      }}
                                    >
                                      View Report
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {history.length > 3 && (
                        <div style={{ marginTop: '1.25rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary iq-view-report-btn"
                            onClick={() => setShowOlderResults((prev) => !prev)}
                          >
                            {showOlderResults ? 'Show Latest 3 Only' : `View Older Results (${history.length - 3} more)`}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Stage 2: Simple Instructions */}
          {stage === 'instructions' && (
            <div className="report-card-glow active">
              <div className="rep-card">
                <div className="rep-card-header">
                  <span className="rep-card-label">Before You Start</span>
                  <span className="rep-system-badge">{selectedAgeGroup}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
                  {ASSESSMENT_DOMAINS.map((dom) => (
                    <div key={dom} className="summary-field" style={{ padding: '0.9rem 1rem' }}>
                      <span className="field-val" style={{ fontSize: '0.95rem' }}>{dom}</span>
                    </div>
                  ))}
                </div>

                <ul style={{ color: '#cbd5e1', lineHeight: 1.75, paddingLeft: '1.25rem', marginBottom: '1.5rem' }}>
                  <li>You have {Math.round((PATHWAY_CONFIG[selectedAgeGroup]?.totalTimeLimitSec || 960) / 60)} minutes to finish 24 questions.</li>
                  <li>Your answers save automatically so you will not lose progress.</li>
                  <li>You can move back and forward and check skipped questions before submitting.</li>
                  <li>Your score shows how you did in these tasks today—it is not an official IQ score.</li>
                </ul>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                  <button
                    type="button"
                    className="cta-button"
                    onClick={() => {
                      setPracticeIdx(0);
                      setPracticeAns('');
                      setStage('practice');
                    }}
                  >
                    Try 2 Warm-Up Questions
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={startScoredAssessment}>
                    Start Now
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setStage('welcome')}>
                    Back
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage 3: Practice Questions */}
          {stage === 'practice' && (
            <div className="report-card-glow active">
              <div className="rep-card">
                <div className="rep-card-header">
                  <span className="rep-card-label">Warm-Up ({practiceIdx + 1} / {PRACTICE_QUESTIONS.length})</span>
                  <span className="rep-system-badge">Practice Only</span>
                </div>

                <AssessmentQuestionView
                  question={PRACTICE_QUESTIONS[practiceIdx]}
                  selectedAnswer={practiceAns}
                  onSelectAnswer={setPracticeAns}
                />

                {practiceAns && (
                  <div
                    style={{
                      marginTop: '1.25rem',
                      padding: '1rem',
                      borderRadius: 12,
                      background:
                        practiceAns === PRACTICE_QUESTIONS[practiceIdx].expected_answer
                          ? 'rgba(34,197,94,0.12)'
                          : 'rgba(234,179,8,0.12)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      color: '#f1f5f9',
                    }}
                  >
                    <strong>
                      {practiceAns === PRACTICE_QUESTIONS[practiceIdx].expected_answer ? 'Correct! ' : 'Good try! '}
                    </strong>
                    {PRACTICE_QUESTIONS[practiceIdx].explanation}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                  {practiceIdx < PRACTICE_QUESTIONS.length - 1 ? (
                    <button
                      type="button"
                      className="cta-button"
                      onClick={() => {
                        setPracticeIdx((i) => i + 1);
                        setPracticeAns('');
                      }}
                    >
                      Next Warm-Up
                    </button>
                  ) : (
                    <button type="button" className="cta-button" onClick={startScoredAssessment}>
                      Start Assessment
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Stage 4: Active Assessment with Dynamic Question Counting */}
          {stage === 'active' && questions[currentIdx] && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="game-shell-header">
                    <div>
                      <span className="rep-card-label">
                        Question {currentIdx + 1} of {totalQuestionsCount}
                      </span>
                      <div style={{ color: '#94a3b8', fontSize: '0.82rem', marginTop: '0.25rem' }}>
                        Answered: {answeredCount} • Remaining: {remainingCount} • Completion: {completionPct}%
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span className="rep-system-badge" style={{ fontSize: '0.85rem' }}>
                        Time Left: {formatTimer(remainingSec)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          recordTimeOnCurrentQuestion();
                          setStage('review');
                        }}
                      >
                        Review & Submit
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="wave-bar-track" style={{ marginBottom: '1.75rem' }}>
                    <div
                      className="wave-bar-fill"
                      style={{
                        width: `${completionPct}%`,
                        background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                      }}
                    ></div>
                  </div>

                  <AssessmentQuestionView
                    question={questions[currentIdx]}
                    selectedAnswer={answers[questions[currentIdx].id] || ''}
                    onSelectAnswer={(opt) =>
                      setAnswers((prev) => ({ ...prev, [questions[currentIdx].id]: opt }))
                    }
                    memoryRevealedIds={memoryRevealedIds}
                    onMemoryShown={(qid) =>
                      setMemoryRevealedIds((prev) => ({ ...prev, [qid]: true }))
                    }
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={currentIdx === 0}
                      onClick={() => goToQuestion(currentIdx - 1)}
                    >
                      Previous
                    </button>

                    {currentIdx < totalQuestionsCount - 1 ? (
                      <button type="button" className="cta-button" onClick={() => goToQuestion(currentIdx + 1)}>
                        Next Question
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="cta-button"
                        onClick={() => {
                          recordTimeOnCurrentQuestion();
                          setStage('review');
                        }}
                      >
                        Review & Submit
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Question Navigator */}
              <div className="report-card-glow active">
                <div className="rep-card">
                  <span className="rep-card-label" style={{ display: 'block', marginBottom: '1rem' }}>
                    Question List ({answeredCount} Answered, {unansweredCount} Unanswered)
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {questions.map((q, idx) => {
                      const isAnswered = Boolean(answers[q.id]);
                      const isCurrent = idx === currentIdx;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => goToQuestion(idx)}
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            border: isCurrent ? '2px solid #ec4899' : '1px solid rgba(255,255,255,0.12)',
                            background: isAnswered ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.03)',
                            color: '#fff',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stage 5: Review Unanswered & Submit */}
          {stage === 'review' && (
            <div className="report-card-glow active">
              <div className="rep-card">
                <div className="rep-card-header">
                  <span className="rep-card-label">Review Your Answers</span>
                  <span className="rep-system-badge">{completionPct}% Complete</span>
                </div>

                <div className="summary-fields-grid" style={{ marginBottom: '1.5rem' }}>
                  <div className="summary-field">
                    <span className="field-lbl">Total Questions</span>
                    <span className="field-val">{totalQuestionsCount}</span>
                  </div>
                  <div className="summary-field">
                    <span className="field-lbl">Answered</span>
                    <span className="field-val text-green">{answeredCount}</span>
                  </div>
                  <div className="summary-field">
                    <span className="field-lbl">Unanswered / Remaining</span>
                    <span className="field-val">{unansweredCount}</span>
                  </div>
                </div>

                {unansweredIndices.length > 0 ? (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <p style={{ color: '#eab308', marginBottom: '0.75rem' }}>
                      You skipped {unansweredIndices.length} question(s). Click any number below to answer it:
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {unansweredIndices.map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.45rem 0.9rem' }}
                          onClick={() => {
                            questionEnterTimeRef.current = Date.now();
                            setCurrentIdx(idx);
                            setStage('active');
                          }}
                        >
                          Question {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ color: '#22c55e', marginBottom: '1.5rem' }}>
                    All {totalQuestionsCount} questions answered. Ready to see your results!
                  </p>
                )}

                {setupError && <p style={{ color: '#ef4444', marginBottom: '1rem' }}>{setupError}</p>}

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="cta-button"
                    disabled={submitting}
                    onClick={() => handleFinalSubmit()}
                  >
                    {submitting ? 'Calculating Results...' : 'Submit Assessment'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      questionEnterTimeRef.current = Date.now();
                      setStage('active');
                    }}
                  >
                    Back to Questions
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage 6: Final Assessment Report */}
          {stage === 'report' && (
            <AssessmentReportView
              report={finalReport}
              iqStatus={iqStatus}
              history={history}
              onRetake={() => {
                setFinalReport(null);
                setStage('welcome');
              }}
            />
          )}
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
