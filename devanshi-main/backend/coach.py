from typing import Any
from ml.features import COGNITIVE_DOMAINS


def build_coach_overview(
    domain_summary: dict[str, dict[str, Any]],
    ml_result: dict[str, Any],
    iq_status: dict[str, Any],
    total_sessions: int,
) -> dict[str, Any]:
    if total_sessions == 0:
        return {
            "summary": (
                "You haven't completed any brain game sessions yet. Start with any game in the "
                "Brain Games section (such as Memory Matrix or Stroop Test) to build your personal "
                "cognitive baseline."
            ),
            "strengths": [],
            "practice_areas": [],
            "suggested_activities": [
                "Play Memory Matrix (Easy) to establish a Visual Memory baseline.",
                "Play Reaction Speed Test to measure baseline Processing Speed.",
                "Play Stroop Test to measure Attention & response inhibition.",
            ],
            "iq_note": iq_status.get("message", "Official IQ Assessment Not Available."),
        }

    measured_domains = [d for d in domain_summary.values() if d.get("measured")]
    sorted_domains = sorted(measured_domains, key=lambda x: x["score"] or 0, reverse=True)

    strengths = [
        f"{d['domain']}: {d['score']}/100 ({d['accuracy_avg']}% accuracy across {d['sessions_count']} session(s))"
        for d in sorted_domains[:2]
    ]
    practice_areas = [
        f"{d['domain']}: {d['score']}/100 ({d['accuracy_avg']}% accuracy)"
        for d in reversed(sorted_domains[-2:])
        if len(sorted_domains) > 1
    ]
    unmeasured = [name for name in COGNITIVE_DOMAINS if not domain_summary[name]["measured"]]

    recs = ml_result.get("recommendations", [])
    suggested_activities = [
        f"Try {r['game_slug'].replace('-', ' ').title()} ({r['recommended_difficulty']}): {r['reason']}"
        for r in recs[:3]
    ]

    trend = (ml_result.get("trend_analysis") or {}).get("trend", "Building baseline")
    summary = (
        f"Based on {total_sessions} completed game session(s), your overall trend is '{trend}'. "
        f"You have measured performance in {len(measured_domains)} of 7 cognitive domains"
        + (f" ({len(unmeasured)} domain(s) still need baseline sessions)." if unmeasured else ".")
        + " Note: Game scores reflect task performance and are not clinical or standardized IQ scores."
    )

    return {
        "summary": summary,
        "strengths": strengths,
        "practice_areas": practice_areas,
        "unmeasured_domains": unmeasured,
        "suggested_activities": suggested_activities,
        "iq_note": iq_status.get("message", "Official IQ Assessment Not Available."),
    }


def answer_coach_question(
    question: str,
    domain_summary: dict[str, dict[str, Any]],
    ml_result: dict[str, Any],
    iq_status: dict[str, Any],
    total_sessions: int,
    recent_sessions: list[dict[str, Any]],
) -> str:
    q = question.lower().strip()
    overview = build_coach_overview(domain_summary, ml_result, iq_status, total_sessions)

    if any(k in q for k in ["iq", "standardized", "clinical", "test"]):
        if iq_status.get("available") and iq_status.get("latest_result"):
            res = iq_status["latest_result"]
            return (
                f"Your latest authorized IQ assessment ({res['test_name']} v{res['test_version']}) "
                f"recorded a score of {res['iq_score']} (CI: {res.get('confidence_interval') or 'N/A'}). "
                "Standardized IQ results are always kept separate from Brain Games scores."
            )
        return (
            "Official IQ Assessment Not Available: No authorized, licensed standardized IQ test provider "
            "is currently connected. I do not estimate or calculate IQ from browser brain games."
        )

    if any(k in q for k in ["diagnos", "medical", "neuron", "disease", "disorder", "adhd", "dementia"]):
        return (
            "NeuroTrace AI does not provide medical diagnoses and cannot detect active or inactive neurons "
            "through browser-based games. Please consult a qualified healthcare professional for any medical "
            "or clinical concerns."
        )

    if any(k in q for k in ["recommend", "next", "play", "suggest", "practice", "improve"]):
        if overview["suggested_activities"]:
            return "Based on your stored sessions, here is what I recommend next:\n• " + "\n• ".join(
                overview["suggested_activities"]
            )
        return "Start by playing any game at Easy difficulty to establish your baseline."

    if any(k in q for k in ["strength", "best", "strong", "weak", "area"]):
        if total_sessions == 0:
            return overview["summary"]
        parts = []
        if overview["strengths"]:
            parts.append("Top measured areas: " + "; ".join(overview["strengths"]) + ".")
        if overview["practice_areas"]:
            parts.append("Areas for further practice: " + "; ".join(overview["practice_areas"]) + ".")
        if overview.get("unmeasured_domains"):
            parts.append("Not yet tested: " + ", ".join(overview["unmeasured_domains"]) + ".")
        return " ".join(parts)

    if any(k in q for k in ["progress", "trend", "history", "recent", "last"]):
        if not recent_sessions:
            return "You have no recorded game sessions yet. Complete a game to start tracking progress."
        latest = recent_sessions[0]
        return (
            f"{overview['summary']} Your most recent session was {latest['game_slug'].replace('-', ' ').title()} "
            f"({latest['difficulty']}) with {latest['accuracy']}% accuracy and {latest['avg_response_time_ms']} ms "
            f"average response time."
        )

    return (
        f"{overview['summary']} "
        + (
            f"Top strength: {overview['strengths'][0]}. "
            if overview["strengths"]
            else ""
        )
        + "Ask me about your strengths, areas to practice, progress trends, game recommendations, or IQ assessment status."
    )
