import { apiRequest, getStoredToken } from './api';
import { awardLocalRewardsForSession, clearLocalGamification } from './gamificationService';

const LOCAL_SESSIONS_KEY = 'neurotrace_game_sessions';
const LOCAL_REPORTS_KEY = 'neurotrace_saved_reports';

export const COGNITIVE_DOMAINS = [
  'Memory',
  'Attention',
  'Working Memory',
  'Processing Speed',
  'Logical Reasoning',
  'Spatial Reasoning',
  'Numerical Reasoning',
];

export const GAME_CATEGORIES = [
  'All',
  'Memory Games',
  'Logic Games',
  'Pattern Games',
  'Attention Games',
  'Problem-Solving Games',
];

export const GAME_CATALOG = [
  {
    slug: 'memory-matrix',
    name: 'Memory Matrix',
    category: 'Memory Games',
    domain: 'Memory',
    accent: '#a855f7',
    description: 'Remember glowing tiles on a grid and tap their spots.',
    instructions: 'Watch the lit tiles carefully. When they fade, tap the same tiles.',
  },
  {
    slug: 'stroop-test',
    name: 'Stroop Test',
    category: 'Attention Games',
    domain: 'Attention',
    accent: '#ec4899',
    description: 'Pick the ink color of a word while ignoring what the word says.',
    instructions: 'Choose the INK COLOR of the word, not the word itself. Answer quickly and accurately.',
  },
  {
    slug: 'reaction-speed',
    name: 'Reaction Speed Test',
    category: 'Attention Games',
    domain: 'Processing Speed',
    accent: '#3b82f6',
    description: 'Tap as soon as the box turns green to test your reaction time.',
    instructions: 'Wait until the box turns GREEN, then tap right away. Tapping early counts as a miss.',
  },
  {
    slug: 'pattern-detective',
    name: 'Pattern Detective',
    category: 'Pattern Games',
    domain: 'Logical Reasoning',
    accent: '#22c55e',
    description: 'Find the missing number that completes each sequence.',
    instructions: 'Look at the pattern and choose the number that fits next.',
  },
  {
    slug: 'working-memory',
    name: 'Working Memory Challenge',
    category: 'Memory Games',
    domain: 'Working Memory',
    accent: '#8b5cf6',
    description: 'Spot when a symbol matches one shown a few steps earlier.',
    instructions: 'Decide if the current symbol matches the one shown N steps ago.',
  },
  {
    slug: 'spatial-rotation',
    name: 'Spatial Rotation',
    category: 'Pattern Games',
    domain: 'Spatial Reasoning',
    accent: '#06b6d4',
    description: 'Find the shape that has been turned without being flipped.',
    instructions: 'Pick the shape that matches the first shape after turning it.',
  },
  {
    slug: 'number-challenge',
    name: 'Number Challenge',
    category: 'Problem-Solving Games',
    domain: 'Numerical Reasoning',
    accent: '#eab308',
    description: 'Solve quick number questions accurately.',
    instructions: 'Pick the right answer to each number problem as quickly as you can.',
  },
  {
    slug: 'logic-maze',
    name: 'Logic Maze',
    category: 'Logic Games',
    domain: 'Logical Reasoning',
    accent: '#f97316',
    description: 'Plan a clear path from Start to Goal around blocked squares.',
    instructions: 'Use arrow keys or on-screen buttons to reach the green Goal square.',
  },
];

export function getLocalSessions() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveLocalSession(session) {
  const existing = getLocalSessions();
  const next = [{ ...session, id: Date.now(), played_at: new Date().toISOString() }, ...existing];
  localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
  return next[0];
}

export function clearLocalCognitiveData() {
  localStorage.removeItem(LOCAL_SESSIONS_KEY);
  localStorage.removeItem(LOCAL_REPORTS_KEY);
  clearLocalGamification();
}

export function computeLocalDomainSummary(sessions) {
  const summary = {};
  for (const domain of COGNITIVE_DOMAINS) {
    const sub = sessions.filter((s) => s.domain === domain);
    if (sub.length === 0) {
      summary[domain] = {
        domain,
        measured: false,
        score: null,
        accuracy_avg: null,
        avg_rt_ms: null,
        consistency_avg: null,
        sessions_count: 0,
        trend_delta: 0,
        note: 'No sessions recorded yet in this domain.',
      };
      continue;
    }
    const scores = sub.map((s) => {
      const speedEff = Math.min(100, Math.max(5, 100 - s.avg_response_time_ms / 40));
      const mult = s.difficulty === 'Hard' ? 1.2 : s.difficulty === 'Medium' ? 1.15 : 1.0;
      return Math.min(100, (s.accuracy * 0.65 + speedEff * 0.25 + (s.consistency_score || 70) * 0.1) * mult);
    });
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const avgAcc = sub.reduce((a, b) => a + b.accuracy, 0) / sub.length;
    const avgRt = sub.reduce((a, b) => a + b.avg_response_time_ms, 0) / sub.length;
    const avgCons = sub.reduce((a, b) => a + (b.consistency_score || 0), 0) / sub.length;
    summary[domain] = {
      domain,
      measured: true,
      score: Number(avgScore.toFixed(1)),
      accuracy_avg: Number(avgAcc.toFixed(1)),
      avg_rt_ms: Number(avgRt.toFixed(1)),
      consistency_avg: Number(avgCons.toFixed(1)),
      sessions_count: sub.length,
      trend_delta: scores.length >= 2 ? Number((scores[0] - scores[scores.length - 1]).toFixed(1)) : 0,
      note: 'Game-based performance indicator (not a clinical or standardized IQ score).',
    };
  }
  return summary;
}

function _avgAvailable(vals) {
  const valid = vals.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  return Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1));
}

export function computeDashboardThinkingSkills({ assessments = [], games = [], precomputedGameDomains = null }) {
  const sortedAssess = [...assessments].sort(
    (a, b) => new Date(b.completed_at) - new Date(a.completed_at) || (Number(b.id) || 0) - (Number(a.id) || 0)
  );
  const latestAssess = sortedAssess[0] || null;
  const assessDomains = latestAssess?.domain_scores || {};
  const gameDomains = precomputedGameDomains || computeLocalDomainSummary(games);

  const getDomScore = (name) => {
    const fromAssess = assessDomains[name]?.score;
    const fromGame = gameDomains[name]?.measured ? gameDomains[name]?.score : null;
    return _avgAvailable([fromAssess, fromGame]);
  };

  return [
    {
      label: 'Memory',
      score: _avgAvailable([getDomScore('Memory'), getDomScore('Working Memory')]),
      suggestion: 'Try more memory games.',
    },
    {
      label: 'Attention',
      score: _avgAvailable([getDomScore('Attention'), getDomScore('Processing Speed')]),
      suggestion: 'Practise quick focus and matching games.',
    },
    {
      label: 'Logical Thinking',
      score: _avgAvailable([
        getDomScore('Logical Reasoning'),
        getDomScore('Pattern Recognition'),
        getDomScore('Abstract Reasoning'),
      ]),
      suggestion: 'Practise simple logic and pattern puzzles.',
    },
    {
      label: 'Problem Solving',
      score: _avgAvailable([getDomScore('Numerical Reasoning'), getDomScore('Spatial Reasoning')]),
      suggestion: 'Try number or shape rotation challenges.',
    },
  ];
}

export async function recordGameSession(payload, { isAuthenticated, backendOnline }) {
  const domain = GAME_CATALOG.find((g) => g.slug === payload.game_slug)?.domain || 'Logical Reasoning';
  const enriched = { ...payload, domain };
  if (isAuthenticated && backendOnline && getStoredToken()) {
    return apiRequest('/api/games/sessions', {
      method: 'POST',
      body: JSON.stringify(enriched),
    });
  }
  const existing = getLocalSessions();
  if (enriched.client_session_key && existing.some((s) => s.client_session_key === enriched.client_session_key)) {
    return { session: existing.find((s) => s.client_session_key === enriched.client_session_key), xp_earned: 0, newly_unlocked_achievements: [], completed_challenges: [], duplicate: true };
  }
  const saved = saveLocalSession(enriched);
  const all = [saved, ...existing];
  const rewards = awardLocalRewardsForSession(saved, all);
  return {
    session: saved,
    ...rewards,
    adaptive_next: {
      recommended_difficulty:
        payload.accuracy >= 85
          ? payload.difficulty === 'Easy'
            ? 'Medium'
            : 'Hard'
          : payload.accuracy < 55
          ? 'Easy'
          : payload.difficulty,
      reason: `Based on ${payload.accuracy}% accuracy in this game.`,
    },
  };
}

export async function fetchAnalysisSummary({ isAuthenticated, backendOnline }) {
  if (isAuthenticated && backendOnline && getStoredToken()) {
    return apiRequest('/api/analysis/summary');
  }
  const sessions = getLocalSessions();
  const domains = computeLocalDomainSummary(sessions);
  const measured = Object.values(domains).filter((d) => d.measured);
  const sorted = [...measured].sort((a, b) => (b.score || 0) - (a.score || 0));

  const localRecommendations = GAME_CATALOG.filter((g) => !sessions.some((s) => s.game_slug === g.slug))
    .slice(0, 4)
    .map((g) => ({
      game_slug: g.slug,
      domain: g.domain,
      recommended_difficulty: 'Easy',
      reason: `Not yet played — complete a baseline ${g.domain} session.`,
    }));

  return {
    total_games_completed: sessions.length,
    domains,
    recommendations: localRecommendations,
    iq_assessment: {
      available: false,
      status_label: 'Official IQ Assessment Not Available',
      message:
        'Official IQ Assessment Not Available. No authorized and validated standardized IQ test provider is configured. NeuroTrace AI does not generate fake IQ questions or unvalidated IQ scores.',
      latest_result: null,
    },
    combined_report: {
      strengths: sorted.slice(0, 2).map((d) => `${d.domain}: ${d.score}/100 (${d.accuracy_avg}% accuracy)`),
      practice_areas:
        sorted.length > 1
          ? sorted.slice(-2).reverse().map((d) => `${d.domain}: ${d.score}/100 (${d.accuracy_avg}% accuracy)`)
          : [],
      recommendations: localRecommendations,
      methodology_note:
        'Standardized IQ results and Brain Games performance indicators are presented separately and are never averaged together.',
    },
    progress_timeline: [...sessions]
      .reverse()
      .map((s, idx) => ({
        index: idx + 1,
        played_at: s.played_at,
        game_slug: s.game_slug,
        domain: s.domain,
        score: s.score,
        accuracy: s.accuracy,
        avg_rt_ms: s.avg_response_time_ms,
      })),
  };
}
