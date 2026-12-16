from typing import Any
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.linear_model import LinearRegression

ASSESSMENT_DOMAINS = [
    "Logical Reasoning",
    "Abstract Reasoning",
    "Pattern Recognition",
    "Verbal Reasoning",
    "Numerical Reasoning",
    "Spatial Reasoning",
    "Working Memory",
    "Processing Speed",
]

DOMAIN_TO_GAME = {
    "Logical Reasoning": ("logic-maze", "Logic Maze"),
    "Abstract Reasoning": ("pattern-detective", "Pattern Detective"),
    "Pattern Recognition": ("pattern-detective", "Pattern Detective"),
    "Verbal Reasoning": ("stroop-test", "Stroop Test"),
    "Numerical Reasoning": ("number-challenge", "Number Challenge"),
    "Spatial Reasoning": ("spatial-rotation", "Spatial Rotation"),
    "Working Memory": ("working-memory", "Working Memory Challenge"),
    "Processing Speed": ("reaction-speed", "Reaction Speed Test"),
}

DIFFICULTY_WEIGHT = {"Easy": 1.0, "Medium": 1.15, "Hard": 1.3}

# Age-pathway pacing reference (milliseconds) so children & older adults are never scored against adult speed norms
AGE_RT_BASELINE_MS = {
    "Child (6-12)": 26000.0,
    "Adolescent (13-17)": 20000.0,
    "Adult (18-64)": 18000.0,
    "Older Adult (65+)": 25000.0,
}


def score_cognitive_assessment(
    items: list[dict[str, Any]],
    age_group: str,
    total_time_ms: int,
    previous_sessions: list[Any] | None = None,
) -> dict[str, Any]:
    """
    Documented, deterministic scoring engine for NeuroTrace's own 8-domain cognitive activities.
    Produces an experimental Cognitive Performance Score (0-100) — NEVER converted to an IQ score.
    """
    rows = []
    for item in items:
        is_unanswered = bool(item.get("is_unanswered")) or not str(item.get("user_answer", "")).strip()
        user_ans = str(item.get("user_answer", "")).strip().lower()
        exp_ans = str(item.get("expected_answer", "")).strip().lower()
        is_correct = (not is_unanswered) and (user_ans == exp_ans)
        rows.append(
            {
                "question_id": item["question_id"],
                "domain": item["domain"],
                "difficulty": item["difficulty"],
                "question_type": item["question_type"],
                "user_answer": item.get("user_answer", ""),
                "expected_answer": item["expected_answer"],
                "is_correct": is_correct,
                "is_unanswered": is_unanswered,
                "response_time_ms": float(item.get("response_time_ms", 0.0)),
                "weight": DIFFICULTY_WEIGHT.get(item["difficulty"], 1.0),
            }
        )

    df = pd.DataFrame(rows)
    total_questions = int(len(df))
    correct_answers = int(df["is_correct"].sum())
    unanswered_questions = int(df["is_unanswered"].sum())
    incorrect_answers = total_questions - correct_answers - unanswered_questions

    answered_df = df[~df["is_unanswered"]]
    valid_rts = answered_df["response_time_ms"].to_numpy(dtype=float)
    avg_rt_ms = float(np.mean(valid_rts)) if len(valid_rts) > 0 else 0.0

    # Consistency = 1 - CV(RT) scaled 0-100
    if len(valid_rts) >= 2 and np.mean(valid_rts) > 0:
        cv = float(np.std(valid_rts) / np.mean(valid_rts))
        consistency_score = float(np.clip((1.0 - min(cv, 1.0)) * 100.0, 0.0, 100.0))
    elif len(valid_rts) == 1:
        consistency_score = 100.0
    else:
        consistency_score = 0.0

    rt_ref = AGE_RT_BASELINE_MS.get(age_group, 18000.0)
    speed_efficiency = (
        float(np.clip(100.0 - (avg_rt_ms / (rt_ref / 70.0)), 15.0, 100.0))
        if avg_rt_ms > 0
        else 0.0
    )

    domain_scores: dict[str, dict[str, Any]] = {}
    for domain in ASSESSMENT_DOMAINS:
        sub = df[df["domain"] == domain]
        if sub.empty:
            continue
        d_total = int(len(sub))
        d_correct = int(sub["is_correct"].sum())
        d_unanswered = int(sub["is_unanswered"].sum())
        d_incorrect = d_total - d_correct - d_unanswered
        d_acc = (d_correct / d_total) * 100.0
        d_weighted_acc = float(
            np.clip(
                (sub["is_correct"].astype(float) * sub["weight"]).sum() / sub["weight"].sum() * 100.0,
                0.0,
                100.0,
            )
        )
        d_rts = sub[~sub["is_unanswered"]]["response_time_ms"].to_numpy(dtype=float)
        d_avg_rt = float(np.mean(d_rts)) if len(d_rts) > 0 else 0.0
        d_speed = (
            float(np.clip(100.0 - (d_avg_rt / (rt_ref / 70.0)), 15.0, 100.0))
            if d_avg_rt > 0
            else 0.0
        )
        d_score = round(float(np.clip(d_weighted_acc * 0.78 + d_speed * 0.22, 0.0, 100.0)), 1)

        domain_scores[domain] = {
            "domain": domain,
            "score": d_score,
            "accuracy": round(d_acc, 1),
            "correct": d_correct,
            "incorrect": d_incorrect,
            "unanswered": d_unanswered,
            "total": d_total,
            "avg_rt_ms": round(d_avg_rt, 1),
        }

    # Overall weighted accuracy + speed + consistency -> Experimental Cognitive Performance Score (0-100)
    overall_weighted_acc = float(
        np.clip(
            (df["is_correct"].astype(float) * df["weight"]).sum() / max(df["weight"].sum(), 1e-6) * 100.0,
            0.0,
            100.0,
        )
    )
    cognitive_performance_score = round(
        float(np.clip(overall_weighted_acc * 0.70 + speed_efficiency * 0.15 + consistency_score * 0.15, 0.0, 100.0)),
        1,
    )

    sorted_domains = sorted(domain_scores.values(), key=lambda x: x["score"], reverse=True)
    strengths = [
        f"{d['domain']}: {d['score']}/100 ({d['correct']}/{d['total']} correct, {d['avg_rt_ms']} ms avg)"
        for d in sorted_domains[:3]
    ]
    practice_areas = [
        f"{d['domain']}: {d['score']}/100 ({d['correct']}/{d['total']} correct)"
        for d in reversed(sorted_domains[-3:])
        if len(sorted_domains) > 2
    ]

    recommendations = []
    for d in reversed(sorted_domains[-3:]):
        slug, game_name = DOMAIN_TO_GAME.get(d["domain"], ("pattern-detective", "Pattern Detective"))
        rec_diff = "Easy" if d["accuracy"] < 55 else ("Medium" if d["accuracy"] < 85 else "Hard")
        recommendations.append(
            {
                "domain": d["domain"],
                "game_slug": slug,
                "game_name": game_name,
                "recommended_difficulty": rec_diff,
                "reason": (
                    f"In {d['domain']}, you scored {d['score']}/100 ({d['accuracy']}% accuracy). "
                    f"Practicing {game_name} ({rec_diff}) can help build familiarity with this type of question."
                ),
            }
        )

    # Historical AI comparison using Pandas/Scikit-learn when previous assessments exist
    ai_insights = _build_ai_assessment_insights(
        cognitive_performance_score=cognitive_performance_score,
        domain_scores=domain_scores,
        age_group=age_group,
        previous_sessions=previous_sessions or [],
    )

    return {
        "scored_items": rows,
        "summary": {
            "total_questions": total_questions,
            "correct_answers": correct_answers,
            "incorrect_answers": incorrect_answers,
            "unanswered_questions": unanswered_questions,
            "accuracy_pct": round((correct_answers / max(total_questions, 1)) * 100.0, 1),
            "total_time_ms": total_time_ms,
            "avg_response_time_ms": round(avg_rt_ms, 1),
            "consistency_score": round(consistency_score, 1),
            "cognitive_performance_score": cognitive_performance_score,
            "scoring_rules": (
                "Experimental Cognitive Performance Score (0-100) = 70% difficulty-weighted accuracy + "
                "15% age-pathway response pacing + 15% response-time consistency. "
                "This is NOT an IQ score and is never converted to an IQ number."
            ),
        },
        "domain_scores": domain_scores,
        "strengths": strengths,
        "practice_areas": practice_areas,
        "recommendations": recommendations,
        "ai_insights": ai_insights,
    }


def _build_ai_assessment_insights(
    cognitive_performance_score: float,
    domain_scores: dict[str, dict[str, Any]],
    age_group: str,
    previous_sessions: list[Any],
) -> dict[str, Any]:
    prev_scores = [float(s.cognitive_performance_score) for s in previous_sessions]
    all_scores = prev_scores + [cognitive_performance_score]

    delta_vs_previous = round(cognitive_performance_score - prev_scores[-1], 1) if prev_scores else None

    trend = "Baseline Established"
    slope = 0.0
    if len(all_scores) >= 2:
        X = np.arange(len(all_scores), dtype=float).reshape(-1, 1)
        y = np.array(all_scores, dtype=float)
        lr = LinearRegression().fit(X, y)
        slope = round(float(lr.coef_[0]), 2)
        trend = "Improving" if slope > 1.0 else ("Declining" if slope < -1.0 else "Stable")

    cluster_profile = None
    if len(domain_scores) >= 3:
        vals = np.array([[d["score"], d["accuracy"]] for d in domain_scores.values()], dtype=float)
        n_clusters = min(2, len(vals))
        km = KMeans(n_clusters=n_clusters, random_state=42, n_init=10).fit(vals)
        cluster_profile = f"Grouped 8 domains into {n_clusters} empirical performance tier(s) (KMeans inertia {km.inertia_:.1f})."

    return {
        "is_experimental": True,
        "age_pathway": age_group,
        "previous_assessments_count": len(previous_sessions),
        "delta_vs_previous": delta_vs_previous,
        "trend": trend,
        "trend_slope": slope,
        "domain_clustering_note": cluster_profile,
        "interpretation": (
            f"This report uses the {age_group} pathway. Your NeuroTrace Cognitive Performance Score is "
            f"{cognitive_performance_score}/100"
            + (
                f" ({'+' if delta_vs_previous >= 0 else ''}{delta_vs_previous} compared to your previous assessment)."
                if delta_vs_previous is not None
                else " (your starting baseline)."
            )
            + " This score reflects how you performed on these activities today—it is not an official IQ score "
            "and does not measure overall intelligence."
        ),
    }
