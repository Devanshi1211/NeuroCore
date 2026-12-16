import { apiRequest, getStoredToken } from './api';
import { getLocalCognitiveAssessments } from './cognitiveAssessmentEngine';

const LOCAL_XP_KEY = 'neurotrace_xp_transactions';
const LOCAL_ACHIEVEMENTS_KEY = 'neurotrace_achievements';

export const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Beginner', min_xp: 0, next_xp: 100 },
  { level: 2, title: 'Learner', min_xp: 100, next_xp: 250 },
  { level: 3, title: 'Active Learner', min_xp: 250, next_xp: 500 },
  { level: 4, title: 'Skilled Player', min_xp: 500, next_xp: 900 },
  { level: 5, title: 'Expert Player', min_xp: 900, next_xp: null },
];

export const ACHIEVEMENT_CATALOG = [
  { badge_key: 'first-game', title: 'First Game', description: 'Complete your first game.' },
  { badge_key: 'memory-explorer', title: 'Memory Explorer', description: 'Complete memory activities.' },
  { badge_key: 'logic-explorer', title: 'Logic Explorer', description: 'Complete logic games.' },
  { badge_key: 'pattern-finder', title: 'Pattern Finder', description: 'Complete pattern games.' },
  { badge_key: 'streak-5', title: '5-Day Streak', description: 'Practise for five consecutive days.' },
  { badge_key: 'games-25', title: '25 Games Completed', description: 'Complete 25 games.' },
];

export const DAILY_CHALLENGES = [
  {
    key: 'daily-memory',
    title: 'Complete one memory game.',
    game_slugs: ['memory-matrix', 'working-memory'],
    xp_reward: 30,
  },
  {
    key: 'daily-logic',
    title: 'Solve one logic puzzle.',
    game_slugs: ['logic-maze', 'number-challenge'],
    xp_reward: 30,
  },
  {
    key: 'daily-pattern',
    title: 'Play one pattern game.',
    game_slugs: ['pattern-detective', 'spatial-rotation'],
    xp_reward: 30,
  },
];

export function computeLevelInfo(totalXp) {
  let current = LEVEL_THRESHOLDS[0];
  for (const tier of LEVEL_THRESHOLDS) {
    if (totalXp >= tier.min_xp) current = tier;
  }
  if (current.next_xp === null) {
    return {
      level: current.level,
      level_title: current.title,
      total_xp: totalXp,
      xp_for_next_level: 0,
      next_level_xp_target: current.min_xp,
      xp_progress_pct: 100,
    };
  }
  const span = current.next_xp - current.min_xp;
  const gained = totalXp - current.min_xp;
  return {
    level: current.level,
    level_title: current.title,
    total_xp: totalXp,
    xp_for_next_level: Math.max(0, current.next_xp - totalXp),
    next_level_xp_target: current.next_xp,
    xp_progress_pct: Math.max(0, Math.min(100, Math.round((gained / Math.max(span, 1)) * 100))),
  };
}

function getLocalXPList() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_XP_KEY) || '[]');
  } catch {
    return [];
  }
}

function getLocalUnlockedAchievements() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ACHIEVEMENTS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function clearLocalGamification() {
  localStorage.removeItem(LOCAL_XP_KEY);
  localStorage.removeItem(LOCAL_ACHIEVEMENTS_KEY);
}

function toDayStr(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}

export function computeLocalPracticeStreak(sessions, assessments) {
  const days = new Set();
  for (const s of sessions) {
    if (s.played_at) days.add(toDayStr(s.played_at));
  }
  for (const a of assessments) {
    if (a.completed_at) days.add(toDayStr(a.completed_at));
  }
  if (days.size === 0) return 0;

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yest = new Date(today);
  yest.setUTCDate(yest.getUTCDate() - 1);
  const yestStr = yest.toISOString().slice(0, 10);

  let cursor = days.has(todayStr) ? new Date(todayStr + 'T00:00:00Z') : days.has(yestStr) ? new Date(yestStr + 'T00:00:00Z') : null;
  if (!cursor) return 0;

  let streak = 0;
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function awardLocalRewardsForSession(session, allSessions) {
  const txs = getLocalXPList();
  const gameKey = `game_session:${session.client_session_key || session.id}`;
  let xpEarned = 0;

  const awardOnce = (key, amount, reason) => {
    if (txs.some((t) => t.key === key)) return 0;
    txs.push({ key, amount, reason, created_at: new Date().toISOString() });
    return amount;
  };

  const diffBonus = session.difficulty === 'Hard' ? 20 : session.difficulty === 'Medium' ? 10 : 0;
  const accBonus = session.accuracy >= 80 ? 10 : 0;
  xpEarned += awardOnce(gameKey, 20 + diffBonus + accBonus, `Completed ${session.game_slug}`);

  const todayStr = new Date().toISOString().slice(0, 10);
  const completedChallenges = [];
  for (const ch of DAILY_CHALLENGES) {
    if (ch.game_slugs.includes(session.game_slug)) {
      const chKey = `daily_challenge:${ch.key}:${todayStr}`;
      const added = awardOnce(chKey, ch.xp_reward, ch.title);
      if (added > 0) {
        xpEarned += added;
        completedChallenges.push(ch.title);
      }
    }
  }
  localStorage.setItem(LOCAL_XP_KEY, JSON.stringify(txs));

  // Achievements
  const unlocked = getLocalUnlockedAchievements();
  const totalGames = allSessions.length;
  const playedSlugs = new Set(allSessions.map((s) => s.game_slug));
  const streak = computeLocalPracticeStreak(allSessions, getLocalCognitiveAssessments());

  const conditions = {
    'first-game': totalGames >= 1,
    'memory-explorer': playedSlugs.has('memory-matrix') || playedSlugs.has('working-memory'),
    'logic-explorer': playedSlugs.has('logic-maze'),
    'pattern-finder': playedSlugs.has('pattern-detective'),
    'streak-5': streak >= 5,
    'games-25': totalGames >= 25,
  };

  const newlyUnlocked = [];
  for (const item of ACHIEVEMENT_CATALOG) {
    if (conditions[item.badge_key] && !unlocked[item.badge_key]) {
      unlocked[item.badge_key] = new Date().toISOString();
      newlyUnlocked.push(item);
    }
  }
  localStorage.setItem(LOCAL_ACHIEVEMENTS_KEY, JSON.stringify(unlocked));

  return {
    xp_earned: xpEarned,
    newly_unlocked_achievements: newlyUnlocked,
    completed_challenges: completedChallenges,
  };
}

export function buildLocalProgressSummary(sessions) {
  const txs = getLocalXPList();
  const totalXp = txs.reduce((a, t) => a + Number(t.amount || 0), 0);
  const levelInfo = computeLevelInfo(totalXp);
  const assessments = getLocalCognitiveAssessments();
  const streakDays = computeLocalPracticeStreak(sessions, assessments);

  const skillGroups = {
    Memory: ['memory-matrix', 'working-memory'],
    'Logical Thinking': ['logic-maze'],
    'Pattern Recognition': ['pattern-detective', 'spatial-rotation'],
    'Problem Solving': ['number-challenge', 'stroop-test', 'reaction-speed'],
  };
  const skillProgress = {};
  for (const [skill, slugs] of Object.entries(skillGroups)) {
    const sub = sessions.filter((s) => slugs.includes(s.game_slug));
    if (sub.length === 0) {
      skillProgress[skill] = { score: null, sessions_count: 0 };
    } else {
      const avg = sub.reduce((a, s) => a + Number(s.score || 0), 0) / sub.length;
      skillProgress[skill] = { score: Math.min(100, Number(avg.toFixed(1))), sessions_count: sub.length };
    }
  }

  const unlocked = getLocalUnlockedAchievements();
  const achievements = ACHIEVEMENT_CATALOG.map((item) => ({
    ...item,
    unlocked: Boolean(unlocked[item.badge_key]),
    unlocked_at: unlocked[item.badge_key] || null,
  }));

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySlugs = new Set(sessions.filter((s) => s.played_at && toDayStr(s.played_at) === todayStr).map((s) => s.game_slug));
  const dailyChallenges = DAILY_CHALLENGES.map((ch) => ({
    key: ch.key,
    title: ch.title,
    xp_reward: ch.xp_reward,
    completed: ch.game_slugs.some((slug) => todaySlugs.has(slug)),
    date: todayStr,
  }));

  return {
    ...levelInfo,
    games_played: sessions.length,
    streak_days: streakDays,
    skill_progress: skillProgress,
    achievements,
    daily_challenges: dailyChallenges,
    note: 'XP, levels, streaks, and skill percentages show NeuroTrace game activity only and are not IQ scores.',
  };
}

export async function fetchProgressSummary({ isAuthenticated, backendOnline, localSessions = [] }) {
  if (isAuthenticated && backendOnline && getStoredToken()) {
    try {
      return await apiRequest('/api/progress/summary');
    } catch {
      // fallback
    }
  }
  return buildLocalProgressSummary(localSessions);
}
