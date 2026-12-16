from typing import Any
import numpy as np
import pandas as pd

COGNITIVE_DOMAINS = [
    "Memory",
    "Attention",
    "Working Memory",
    "Processing Speed",
    "Logical Reasoning",
    "Spatial Reasoning",
    "Numerical Reasoning",
]

GAME_DOMAIN_MAP = {
    "memory-matrix": "Memory",
    "stroop-test": "Attention",
    "reaction-speed": "Processing Speed",
    "pattern-detective": "Logical Reasoning",
    "working-memory": "Working Memory",
    "spatial-rotation": "Spatial Reasoning",
    "number-challenge": "Numerical Reasoning",
    "logic-maze": "Logical Reasoning",
}

DIFFICULTY_WEIGHT = {"Easy": 1.0, "Medium": 1.15, "Hard": 1.3}


def sessions_to_dataframe(sessions: list[Any]) -> pd.DataFrame:
    if not sessions:
        return pd.DataFrame()

    rows = []
    for s in sessions:
        rows.append(
            {
                "id": s.id,
                "game_slug": s.game_slug,
                "domain": s.domain or GAME_DOMAIN_MAP.get(s.game_slug, "Logical Reasoning"),
                "difficulty": s.difficulty,
                "difficulty_num": {"Easy": 1, "Medium": 2, "Hard": 3}.get(s.difficulty, 1),
                "score": float(s.score),
                "accuracy": float(s.accuracy),
                "avg_rt_ms": float(s.avg_response_time_ms),
                "correct_count": int(s.correct_count),
                "incorrect_count": int(s.incorrect_count),
                "completion_time_ms": int(s.completion_time_ms),
                "consistency_score": float(s.consistency_score or 0.0),
                "played_at": s.played_at,
            }
        )

    df = pd.DataFrame(rows)
    df["played_at"] = pd.to_datetime(df["played_at"], utc=True)
    df = df.sort_values("played_at").reset_index(drop=True)

    # Feature engineering
    df["rt_seconds"] = df["avg_rt_ms"] / 1000.0
    df["speed_efficiency"] = np.clip(100.0 - (df["avg_rt_ms"] / 40.0), 5.0, 100.0)
    df["difficulty_mult"] = df["difficulty"].map(DIFFICULTY_WEIGHT).fillna(1.0)
    df["composite_index"] = np.clip(
        (df["accuracy"] * 0.65 + df["speed_efficiency"] * 0.25 + df["consistency_score"] * 0.10)
        * np.minimum(df["difficulty_mult"], 1.2),
        0.0,
        100.0,
    )
    df["session_seq"] = np.arange(len(df))
    df["rolling_accuracy_3"] = df["accuracy"].rolling(window=3, min_periods=1).mean()
    df["accuracy_delta"] = df["accuracy"].diff().fillna(0.0)
    return df


def compute_domain_summary(df: pd.DataFrame) -> dict[str, dict[str, Any]]:
    summary: dict[str, dict[str, Any]] = {}
    for domain in COGNITIVE_DOMAINS:
        sub = df[df["domain"] == domain] if not df.empty else pd.DataFrame()
        if sub.empty:
            summary[domain] = {
                "domain": domain,
                "measured": False,
                "score": None,
                "accuracy_avg": None,
                "avg_rt_ms": None,
                "consistency_avg": None,
                "sessions_count": 0,
                "trend_delta": 0.0,
                "note": "No sessions recorded yet in this domain.",
            }
            continue

        trend_delta = 0.0
        if len(sub) >= 2:
            trend_delta = float(sub["composite_index"].iloc[-1] - sub["composite_index"].iloc[0])

        summary[domain] = {
            "domain": domain,
            "measured": True,
            "score": round(float(sub["composite_index"].mean()), 1),
            "accuracy_avg": round(float(sub["accuracy"].mean()), 1),
            "avg_rt_ms": round(float(sub["avg_rt_ms"].mean()), 1),
            "consistency_avg": round(float(sub["consistency_score"].mean()), 1),
            "sessions_count": int(len(sub)),
            "trend_delta": round(trend_delta, 1),
            "note": "Game-based performance indicator (not a clinical or standardized IQ score).",
        }
    return summary
