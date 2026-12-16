from datetime import date, datetime, timedelta, timezone
from typing import Any
from sqlalchemy.orm import Session

from models import (
    CognitiveAssessmentSession,
    GameSession,
    User,
    UserAchievement,
    XPTransaction,
)

LEVEL_THRESHOLDS = [
    {"level": 1, "title": "Beginner", "min_xp": 0, "next_xp": 100},
    {"level": 2, "title": "Learner", "min_xp": 100, "next_xp": 250},
    {"level": 3, "title": "Active Learner", "min_xp": 250, "next_xp": 500},
    {"level": 4, "title": "Skilled Player", "min_xp": 500, "next_xp": 900},
    {"level": 5, "title": "Expert Player", "min_xp": 900, "next_xp": None},
]

ACHIEVEMENT_CATALOG = [
    {
        "badge_key": "first-game",
        "title": "First Game",
        "description": "Complete your first brain game.",
    },
    {
        "badge_key": "memory-explorer",
        "title": "Memory Explorer",
        "description": "Complete a memory activity.",
    },
    {
        "badge_key": "logic-explorer",
        "title": "Logic Explorer",
        "description": "Complete a logic game.",
    },
    {
        "badge_key": "pattern-finder",
        "title": "Pattern Finder",
        "description": "Complete a pattern game.",
    },
    {
        "badge_key": "streak-5",
        "title": "5-Day Streak",
        "description": "Practise for five days in a row.",
    },
    {
        "badge_key": "games-25",
        "title": "25 Games Completed",
        "description": "Complete 25 brain games.",
    },
]

DAILY_CHALLENGES = [
    {
        "key": "daily-memory",
        "title": "Complete one memory game",
        "game_slugs": ["memory-matrix", "working-memory"],
        "xp_reward": 30,
    },
    {
        "key": "daily-logic",
        "title": "Solve one logic puzzle",
        "game_slugs": ["logic-maze", "number-challenge"],
        "xp_reward": 30,
    },
    {
        "key": "daily-pattern",
        "title": "Play one pattern game",
        "game_slugs": ["pattern-detective", "spatial-rotation"],
        "xp_reward": 30,
    },
]


def compute_level_info(total_xp: int) -> dict[str, Any]:
    current = LEVEL_THRESHOLDS[0]
    for tier in LEVEL_THRESHOLDS:
        if total_xp >= tier["min_xp"]:
            current = tier
    if current["next_xp"] is None:
        return {
            "level": current["level"],
            "level_title": current["title"],
            "total_xp": total_xp,
            "xp_for_next_level": 0,
            "next_level_xp_target": current["min_xp"],
            "xp_progress_pct": 100,
        }
    span = current["next_xp"] - current["min_xp"]
    gained = total_xp - current["min_xp"]
    pct = max(0, min(100, round((gained / max(span, 1)) * 100)))
    return {
        "level": current["level"],
        "level_title": current["title"],
        "total_xp": total_xp,
        "xp_for_next_level": max(0, current["next_xp"] - total_xp),
        "next_level_xp_target": current["next_xp"],
        "xp_progress_pct": pct,
    }


def calculate_game_xp(difficulty: str, accuracy: float) -> int:
    base = 20
    diff_bonus = {"Easy": 0, "Medium": 10, "Hard": 20}.get(difficulty, 0)
    acc_bonus = 10 if accuracy >= 80.0 else 0
    return base + diff_bonus + acc_bonus


def _to_utc_date(dt: datetime) -> date:
    if dt.tzinfo is None:
        return dt.date()
    return dt.astimezone(timezone.utc).date()


def compute_practice_streak(db: Session, user_id: int) -> int:
    game_dates = [
        _to_utc_date(s.played_at)
        for s in db.query(GameSession).filter(GameSession.user_id == user_id).all()
        if s.played_at
    ]
    assess_dates = [
        _to_utc_date(a.completed_at)
        for a in db.query(CognitiveAssessmentSession).filter(CognitiveAssessmentSession.user_id == user_id).all()
        if a.completed_at
    ]
    active_days = set(game_dates + assess_dates)
    if not active_days:
        return 0

    today = datetime.now(timezone.utc).date()
    if today in active_days:
        cursor = today
    elif (today - timedelta(days=1)) in active_days:
        cursor = today - timedelta(days=1)
    else:
        return 0

    streak = 0
    while cursor in active_days:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak


def award_xp_once(
    db: Session, user_id: int, source_type: str, source_id: str, xp_amount: int, reason: str
) -> int:
    existing = (
        db.query(XPTransaction)
        .filter(
            XPTransaction.user_id == user_id,
            XPTransaction.source_type == source_type,
            XPTransaction.source_id == source_id,
        )
        .first()
    )
    if existing:
        return 0
    db.add(
        XPTransaction(
            user_id=user_id,
            source_type=source_type,
            source_id=source_id,
            xp_amount=xp_amount,
            reason=reason,
        )
    )
    return xp_amount


def evaluate_and_unlock_achievements(db: Session, user_id: int) -> list[dict[str, Any]]:
    sessions = db.query(GameSession).filter(GameSession.user_id == user_id).all()
    total_games = len(sessions)
    played_slugs = {s.game_slug for s in sessions}
    streak = compute_practice_streak(db, user_id)

    conditions = {
        "first-game": total_games >= 1,
        "memory-explorer": bool(played_slugs & {"memory-matrix", "working-memory"}),
        "logic-explorer": "logic-maze" in played_slugs,
        "pattern-finder": "pattern-detective" in played_slugs,
        "streak-5": streak >= 5,
        "games-25": total_games >= 25,
    }

    existing_keys = {
        a.badge_key
        for a in db.query(UserAchievement).filter(UserAchievement.user_id == user_id).all()
    }

    newly_unlocked: list[dict[str, Any]] = []
    for item in ACHIEVEMENT_CATALOG:
        key = item["badge_key"]
        if conditions.get(key) and key not in existing_keys:
            row = UserAchievement(
                user_id=user_id,
                badge_key=key,
                title=item["title"],
                description=item["description"],
            )
            db.add(row)
            newly_unlocked.append(item)
    return newly_unlocked


def process_game_rewards(db: Session, user: User, session: GameSession) -> dict[str, Any]:
    xp_earned = 0
    game_xp = calculate_game_xp(session.difficulty, float(session.accuracy))
    xp_earned += award_xp_once(
        db,
        user.id,
        "game_session",
        str(session.id),
        game_xp,
        f"Completed {session.game_slug} ({session.difficulty})",
    )

    today_str = datetime.now(timezone.utc).date().isoformat()
    completed_challenges: list[str] = []
    for ch in DAILY_CHALLENGES:
        if session.game_slug in ch["game_slugs"]:
            src_id = f"{ch['key']}:{today_str}"
            added = award_xp_once(
                db,
                user.id,
                "daily_challenge",
                src_id,
                ch["xp_reward"],
                f"Daily Challenge: {ch['title']}",
            )
            if added > 0:
                xp_earned += added
                completed_challenges.append(ch["title"])

    newly_unlocked = evaluate_and_unlock_achievements(db, user.id)
    db.commit()

    return {
        "xp_earned": xp_earned,
        "newly_unlocked_achievements": newly_unlocked,
        "completed_challenges": completed_challenges,
    }


def build_progress_summary(db: Session, user: User) -> dict[str, Any]:
    sessions = (
        db.query(GameSession)
        .filter(GameSession.user_id == user.id)
        .order_by(GameSession.played_at.desc())
        .all()
    )
    txs = db.query(XPTransaction).filter(XPTransaction.user_id == user.id).all()
    total_xp = sum(int(t.xp_amount) for t in txs)
    level_info = compute_level_info(total_xp)
    streak_days = compute_practice_streak(db, user.id)

    # Skill Progress strictly from real sessions
    skill_groups = {
        "Memory": ["memory-matrix", "working-memory"],
        "Logical Thinking": ["logic-maze"],
        "Pattern Recognition": ["pattern-detective", "spatial-rotation"],
        "Problem Solving": ["number-challenge", "stroop-test", "reaction-speed"],
    }
    skill_progress: dict[str, dict[str, Any]] = {}
    for skill, slugs in skill_groups.items():
        sub = [s for s in sessions if s.game_slug in slugs]
        if not sub:
            skill_progress[skill] = {"score": None, "sessions_count": 0}
        else:
            avg_score = round(sum(float(s.score) for s in sub) / len(sub), 1)
            skill_progress[skill] = {"score": min(100.0, avg_score), "sessions_count": len(sub)}

    # Achievements
    unlocked_rows = {
        a.badge_key: a.unlocked_at.isoformat()
        for a in db.query(UserAchievement).filter(UserAchievement.user_id == user.id).all()
    }
    achievements = [
        {
            **item,
            "unlocked": item["badge_key"] in unlocked_rows,
            "unlocked_at": unlocked_rows.get(item["badge_key"]),
        }
        for item in ACHIEVEMENT_CATALOG
    ]

    # Today's Challenges
    today = datetime.now(timezone.utc).date()
    today_slugs = {
        s.game_slug
        for s in sessions
        if s.played_at and _to_utc_date(s.played_at) == today
    }
    daily_challenges = [
        {
            "key": ch["key"],
            "title": ch["title"],
            "xp_reward": ch["xp_reward"],
            "completed": bool(today_slugs & set(ch["game_slugs"])),
            "date": today.isoformat(),
        }
        for ch in DAILY_CHALLENGES
    ]

    return {
        **level_info,
        "games_played": len(sessions),
        "streak_days": streak_days,
        "skill_progress": skill_progress,
        "achievements": achievements,
        "daily_challenges": daily_challenges,
        "note": "XP, levels, streaks, and skill percentages reflect NeuroTrace activity only and are not IQ scores.",
    }
