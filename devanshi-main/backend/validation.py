from typing import Any
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from models import CognitiveAssessmentItemResponse, CognitiveAssessmentSession


def compute_validation_status(db: Session) -> dict[str, Any]:
    """
    Computes empirical pilot psychometric metrics (item difficulty p-value,
    item-total discrimination, and Cronbach's alpha) strictly from real recorded
    assessment sessions. Never fabricates data and never marks the assessment
    as scientifically validated until all 8 APA/AERA/NCME stages are completed.
    """
    sessions = db.query(CognitiveAssessmentSession).all()
    responses = db.query(CognitiveAssessmentItemResponse).all()
    n_sessions = len(sessions)

    item_stats: list[dict[str, Any]] = []
    cronbach_alpha: float | None = None

    if responses:
        df = pd.DataFrame(
            [
                {
                    "session_id": r.session_id,
                    "question_id": r.question_id,
                    "domain": r.domain,
                    "difficulty": r.difficulty,
                    "correct": 1.0 if r.is_correct else 0.0,
                }
                for r in responses
            ]
        )

        # Item difficulty (p-value = proportion correct) per item
        grouped = df.groupby(["question_id", "domain", "difficulty"], as_index=False).agg(
            attempts=("correct", "count"),
            p_value=("correct", "mean"),
        )

        # Pivot session x question for discrimination & Cronbach's alpha when >= 10 sessions
        pivot = df.pivot_table(index="session_id", columns="question_id", values="correct", fill_value=0.0)
        can_compute_disc = len(pivot) >= 10 and pivot.shape[1] >= 3

        if can_compute_disc:
            item_vars = pivot.var(axis=0, ddof=1)
            total_scores = pivot.sum(axis=1)
            total_var = float(total_scores.var(ddof=1))
            k = pivot.shape[1]
            if total_var > 1e-9 and k > 1:
                cronbach_alpha = round(float((k / (k - 1)) * (1.0 - item_vars.sum() / total_var)), 3)

        for _, row in grouped.iterrows():
            qid = row["question_id"]
            disc: float | None = None
            if can_compute_disc and qid in pivot.columns:
                rest_total = pivot.drop(columns=[qid]).sum(axis=1)
                if pivot[qid].std() > 1e-9 and rest_total.std() > 1e-9:
                    disc = round(float(np.corrcoef(pivot[qid], rest_total)[0, 1]), 3)

            item_stats.append(
                {
                    "question_id": qid,
                    "domain": row["domain"],
                    "calibrated_intent": row["difficulty"],
                    "attempts": int(row["attempts"]),
                    "item_difficulty_p": round(float(row["p_value"]), 3),
                    "item_discrimination_r": disc,
                }
            )

    stages = [
        {
            "stage": "1. Expert Psychological Review",
            "status": "pending",
            "detail": "Awaiting review by licensed cognitive psychologists for construct alignment and cultural fairness.",
        },
        {
            "stage": "2. Pilot Testing",
            "status": "in_progress" if n_sessions > 0 else "pending",
            "detail": f"{n_sessions} real pilot session(s) recorded so far.",
        },
        {
            "stage": "3. Item Difficulty Analysis",
            "status": "in_progress" if n_sessions >= 5 else "pending",
            "detail": (
                f"Tracking empirical p-values across {len(item_stats)} item(s) (requires >= 30 participants per age band for stable calibration)."
            ),
        },
        {
            "stage": "4. Item Discrimination Analysis",
            "status": "in_progress" if n_sessions >= 10 else "pending",
            "detail": "Computes corrected item-total correlation once >= 10 complete sessions exist.",
        },
        {
            "stage": "5. Reliability Testing (Cronbach's alpha)",
            "status": "in_progress" if cronbach_alpha is not None else "pending",
            "detail": f"Current pilot alpha: {cronbach_alpha}" if cronbach_alpha is not None else "Requires >= 10 complete sessions.",
        },
        {
            "stage": "6. Construct Validity Testing",
            "status": "pending",
            "detail": "Factor analysis & convergent/discriminant validity against external benchmarks.",
        },
        {
            "stage": "7. Age-Appropriate Normative Research",
            "status": "pending",
            "detail": "Stratified sampling across Child (6-12), Adolescent (13-17), Adult (18-64), and Older Adult (65+).",
        },
        {
            "stage": "8. Independent Validation",
            "status": "pending",
            "detail": "External peer-reviewed replication prior to any clinical or standardized claims.",
        },
    ]

    return {
        "is_scientifically_validated": False,
        "validation_stage": "Pilot / Unvalidated Research Prototype",
        "standards_framework": "APA / AERA / NCME Standards for Educational and Psychological Testing",
        "pilot_sessions_recorded": n_sessions,
        "cronbach_alpha": cronbach_alpha,
        "stages": stages,
        "item_statistics": item_stats[:30],
    }
