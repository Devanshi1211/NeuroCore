from typing import Any
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from ml.features import GAME_DOMAIN_MAP


def recommend_adaptive_difficulty(df: pd.DataFrame, game_slug: str | None = None) -> dict[str, Any]:
    sub = df[df["game_slug"] == game_slug] if (game_slug and not df.empty) else df
    if sub.empty:
        return {
            "recommended_difficulty": "Easy",
            "reason": "No prior sessions found; starting at Easy establishes a clean baseline.",
            "is_experimental": False,
        }

    recent = sub.tail(3)
    avg_acc = float(recent["accuracy"].mean())
    last_diff = str(recent["difficulty"].iloc[-1])

    if avg_acc >= 85.0:
        next_diff = "Medium" if last_diff == "Easy" else "Hard"
        reason = f"Recent accuracy is {avg_acc:.1f}% (>= 85%), indicating readiness for {next_diff}."
    elif avg_acc < 55.0:
        next_diff = "Easy" if last_diff in ("Easy", "Medium") else "Medium"
        reason = f"Recent accuracy is {avg_acc:.1f}% (< 55%), suggesting {next_diff} to consolidate skills."
    else:
        next_diff = last_diff
        reason = f"Recent accuracy is {avg_acc:.1f}% (55-85% optimal challenge zone); maintaining {next_diff}."

    return {
        "recommended_difficulty": next_diff,
        "reason": reason,
        "is_experimental": False,
    }


def run_ml_analysis(df: pd.DataFrame) -> dict[str, Any]:
    """
    Runs Scikit-learn analysis strictly on the user's real recorded game sessions.
    Never trains on fabricated data. Marks all ML outputs as experimental.
    """
    n_sessions = len(df)
    if n_sessions < 3:
        return {
            "status": "insufficient_data",
            "is_experimental": True,
            "sessions_available": n_sessions,
            "minimum_required": 3,
            "message": (
                f"Only {n_sessions} game session(s) recorded. Play at least 3 sessions "
                "to enable Scikit-learn clustering and trend analysis."
            ),
            "clustering": None,
            "classifiers": None,
            "trend_analysis": None,
            "recommendations": generate_personalized_recommendations(df),
        }

    feature_cols = ["accuracy", "avg_rt_ms", "consistency_score", "difficulty_num", "composite_index"]
    X = df[feature_cols].fillna(0.0).to_numpy(dtype=float)

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # 1. K-Means Clustering (up to 3 clusters depending on sample size)
    n_clusters = min(3, n_sessions)
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    cluster_ids = kmeans.fit_predict(X_scaled)
    df_clustered = df.copy()
    df_clustered["cluster"] = cluster_ids

    cluster_means = df_clustered.groupby("cluster")["composite_index"].mean().sort_values()
    rank_labels = ["Foundational Practice", "Developing Consistency", "Peak Performance"]
    label_map = {}
    for idx, cid in enumerate(cluster_means.index):
        label_idx = min(idx, len(rank_labels) - 1)
        if n_clusters == 2 and idx == 1:
            label_idx = 2
        label_map[int(cid)] = rank_labels[label_idx]

    latest_cluster = int(cluster_ids[-1])
    clustering_result = {
        "model": "KMeans",
        "n_clusters": n_clusters,
        "latest_session_group": label_map[latest_cluster],
        "inertia": round(float(kmeans.inertia_), 3),
        "group_distribution": {
            label_map[int(cid)]: int((cluster_ids == cid).sum()) for cid in np.unique(cluster_ids)
        },
    }

    # 2. Linear Regression Trend Analysis
    seq = df["session_seq"].to_numpy(dtype=float).reshape(-1, 1)
    y_comp = df["composite_index"].to_numpy(dtype=float)
    lr = LinearRegression().fit(seq, y_comp)
    slope = float(lr.coef_[0])
    trend_label = "Improving" if slope > 0.75 else ("Declining" if slope < -0.75 else "Stable")

    trend_result = {
        "model": "LinearRegression",
        "slope_per_session": round(slope, 3),
        "trend": trend_label,
        "r2_score": round(float(lr.score(seq, y_comp)), 3) if np.std(y_comp) > 1e-6 else 0.0,
    }

    # 3. Supervised Classifier (Decision Tree & Random Forest) when >= 6 sessions & >= 2 target classes
    y_tier = (df["composite_index"] >= df["composite_index"].median()).astype(int).to_numpy()
    classifiers_result: dict[str, Any] = {
        "status": "insufficient_data_for_cv",
        "minimum_required": 6,
    }
    if n_sessions >= 6 and len(np.unique(y_tier)) >= 2:
        cv_folds = min(3, int(np.bincount(y_tier).min()))
        if cv_folds >= 2:
            dt = DecisionTreeClassifier(max_depth=3, random_state=42)
            rf = RandomForestClassifier(n_estimators=50, max_depth=4, random_state=42)
            dt_acc = float(cross_val_score(dt, X_scaled, y_tier, cv=cv_folds).mean())
            rf_acc = float(cross_val_score(rf, X_scaled, y_tier, cv=cv_folds).mean())
            rf.fit(X_scaled, y_tier)
            importances = {
                col: round(float(imp), 3)
                for col, imp in zip(feature_cols, rf.feature_importances_)
            }
            classifiers_result = {
                "status": "evaluated",
                "cv_folds": cv_folds,
                "decision_tree_cv_accuracy": round(dt_acc, 3),
                "random_forest_cv_accuracy": round(rf_acc, 3),
                "feature_importances": importances,
            }

    return {
        "status": "ready",
        "is_experimental": True,
        "disclaimer": (
            "Experimental ML pattern analysis computed solely from your recorded game sessions. "
            "Not a clinical or standardized IQ evaluation."
        ),
        "sessions_available": n_sessions,
        "clustering": clustering_result,
        "trend_analysis": trend_result,
        "classifiers": classifiers_result,
        "adaptive_difficulty": recommend_adaptive_difficulty(df),
        "recommendations": generate_personalized_recommendations(df),
    }


def generate_personalized_recommendations(df: pd.DataFrame) -> list[dict[str, Any]]:
    recs: list[dict[str, Any]] = []
    played_slugs = set(df["game_slug"].tolist()) if not df.empty else set()

    # Recommend unplayed games first to build a complete cognitive profile
    for slug, domain in GAME_DOMAIN_MAP.items():
        if slug not in played_slugs:
            recs.append(
                {
                    "game_slug": slug,
                    "domain": domain,
                    "recommended_difficulty": "Easy",
                    "reason": f"Not yet played — complete a baseline {domain} session.",
                    "priority": 1,
                }
            )

    if not df.empty:
        by_game = (
            df.groupby("game_slug")
            .agg(mean_comp=("composite_index", "mean"), mean_acc=("accuracy", "mean"))
            .sort_values("mean_comp")
        )
        for slug, row in by_game.head(3).iterrows():
            adapt = recommend_adaptive_difficulty(df, slug)
            recs.append(
                {
                    "game_slug": slug,
                    "domain": GAME_DOMAIN_MAP.get(slug, "Cognitive"),
                    "recommended_difficulty": adapt["recommended_difficulty"],
                    "reason": (
                        f"Average composite score {row['mean_comp']:.1f} "
                        f"(accuracy {row['mean_acc']:.1f}%). {adapt['reason']}"
                    ),
                    "priority": 2,
                }
            )

    return recs[:5]
