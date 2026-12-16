from datetime import datetime, timezone
from typing import Any
from fastapi import Body, Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, inspect, text
from sqlalchemy.orm import Session

from auth import (
    create_access_token,
    get_current_user,
    hash_password,
    require_consent,
    verify_password,
)
from coach import answer_coach_question, build_coach_overview
from cognitive_assessment_engine import score_cognitive_assessment
from config import get_settings
from gamification import build_progress_summary, process_game_rewards
from validation import compute_validation_status
from database import Base, SessionLocal, engine, get_db
from ml.cognitive_ml import recommend_adaptive_difficulty, run_ml_analysis
from ml.deep_learning import run_deep_learning_analysis
from ml.features import GAME_DOMAIN_MAP, compute_domain_summary, sessions_to_dataframe
from models import (
    AIReport,
    AssessmentCatalog,
    AuthorizedIQResult,
    BrainGame,
    CognitiveAssessmentItemResponse,
    CognitiveAssessmentSession,
    CognitivePerformance,
    GameResponse,
    GameSession,
    IQAssessmentSession,
    MLPrediction,
    ProgressHistory,
    TrainingRecommendation,
    User,
)
from schemas import (
    ChangePasswordRequest,
    CoachQuestionRequest,
    CognitiveAssessmentSubmit,
    DeleteAccountRequest,
    GameSessionCreate,
    IQStartRequest,
    TokenResponse,
    UserLogin,
    UserOut,
    UserProfileUpdate,
    UserRegister,
)

settings = get_settings()

app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BRAIN_GAMES_SEED = [
    ("memory-matrix", "Memory Matrix", "Memory", "Visual-spatial grid recall measuring visual memory performance."),
    ("stroop-test", "Stroop Test", "Attention", "Color-word interference task measuring attention and response inhibition."),
    ("reaction-speed", "Reaction Speed Test", "Processing Speed", "Simple visual reaction task measuring response speed in milliseconds."),
    ("pattern-detective", "Pattern Detective", "Logical Reasoning", "Sequence and rule completion measuring pattern recognition and reasoning."),
    ("working-memory", "Working Memory Challenge", "Working Memory", "N-back recall task measuring active working memory updating."),
    ("spatial-rotation", "Spatial Rotation", "Spatial Reasoning", "Mental rotation of 2D block patterns measuring spatial reasoning."),
    ("number-challenge", "Number Challenge", "Numerical Reasoning", "Rapid arithmetic and missing-operator tasks measuring numerical reasoning."),
    ("logic-maze", "Logic Maze", "Logical Reasoning", "Grid path-finding under constraints measuring planning and problem-solving."),
]

ASSESSMENT_CATALOG_SEED = [
    ("WISC-V-AUTH", "Wechsler Intelligence Scale for Children (Authorized Integration)", "5th Ed.", "Child (6-12)", "Requires authorized Pearson Q-interactive / Q-global license."),
    ("WAIS-IV-ADOL-AUTH", "Standardized Adolescent Cognitive Battery (Authorized Integration)", "4th Ed.", "Adolescent (13-17)", "Requires authorized test publisher API license."),
    ("WAIS-IV-ADULT-AUTH", "Wechsler Adult Intelligence Scale (Authorized Integration)", "4th Ed.", "Adult (18-64)", "Requires authorized Pearson / licensed clinical provider key."),
    ("WAIS-IV-SENIOR-AUTH", "Standardized Older Adult Cognitive Battery (Authorized Integration)", "4th Ed.", "Older Adult (65+)", "Requires authorized test publisher API license."),
]


def _ensure_schema_columns():
    inspector = inspect(engine)
    with engine.begin() as conn:
        if "users" in inspector.get_table_names():
            user_cols = {c["name"] for c in inspector.get_columns("users")}
            if "avatar_url" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT ''"))
            if "token_version" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1"))
        for table_name in ("game_sessions", "cognitive_assessment_sessions"):
            if table_name in inspector.get_table_names():
                cols = {c["name"] for c in inspector.get_columns(table_name)}
                if "client_session_key" not in cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN client_session_key VARCHAR(120)"))


def seed_catalog():
    Base.metadata.create_all(bind=engine)
    _ensure_schema_columns()
    db = SessionLocal()
    try:
        for slug, name, domain, desc in BRAIN_GAMES_SEED:
            if not db.query(BrainGame).filter(BrainGame.slug == slug).first():
                db.add(BrainGame(slug=slug, name=name, domain=domain, description=desc))

        is_auth_configured = bool(settings.AUTHORIZED_IQ_PROVIDER and settings.AUTHORIZED_IQ_API_KEY)
        for code, name, version, age_group, desc in ASSESSMENT_CATALOG_SEED:
            existing = db.query(AssessmentCatalog).filter(AssessmentCatalog.code == code).first()
            if not existing:
                db.add(
                    AssessmentCatalog(
                        code=code,
                        name=name,
                        version=version,
                        age_group=age_group,
                        is_authorized=is_auth_configured,
                        provider=settings.AUTHORIZED_IQ_PROVIDER or "Unconfigured",
                        description=desc,
                    )
                )
        db.commit()
    finally:
        db.close()


seed_catalog()


def _classify_iq_score(score: int | None) -> str | None:
    if score is None:
        return None
    if score < 70:
        return "Very Low"
    if score <= 79:
        return "Low"
    if score <= 89:
        return "Below Average"
    if score <= 109:
        return "Average"
    if score <= 119:
        return "Above Average"
    if score <= 129:
        return "High"
    return "Very High"


def _iq_status_payload(db: Session, user: User) -> dict[str, Any]:
    is_configured = bool(settings.AUTHORIZED_IQ_PROVIDER and settings.AUTHORIZED_IQ_API_KEY)
    latest_result = (
        db.query(AuthorizedIQResult)
        .filter(AuthorizedIQResult.user_id == user.id, AuthorizedIQResult.is_valid_completed == True)
        .order_by(AuthorizedIQResult.assessment_date.desc())
        .first()
    )
    return {
        "available": is_configured,
        "provider": settings.AUTHORIZED_IQ_PROVIDER if is_configured else None,
        "status_label": "Authorized Provider Connected" if is_configured else "Official IQ Score: Not Available",
        "iq_score_display": str(latest_result.iq_score) if latest_result and latest_result.iq_score is not None else "Official IQ Score: Not Available",
        "message": (
            "Authorized standardized IQ assessment provider is connected."
            if is_configured
            else "Official IQ Score: Not Available. No authorized and validated standardized IQ test provider "
            "or license key is configured. NeuroTrace AI does not generate fake IQ questions or convert cognitive performance scores into an IQ number."
        ),
        "required_configuration": [
            "AUTHORIZED_IQ_PROVIDER (e.g., licensed clinical assessment provider identifier)",
            "AUTHORIZED_IQ_API_KEY (valid publisher authorization token)",
        ],
        "latest_result": (
            {
                "test_name": latest_result.test_name,
                "test_version": latest_result.test_version,
                "assessment_date": latest_result.assessment_date.isoformat(),
                "age_group": latest_result.age_group,
                "iq_score": latest_result.iq_score,
                "classification": _classify_iq_score(latest_result.iq_score),
                "confidence_interval": latest_result.confidence_interval,
                "norm_group": latest_result.norm_group,
                "explanation": latest_result.explanation,
            }
            if latest_result
            else None
        ),
    }


def _iso_utc(dt: datetime | None) -> str:
    if dt is None:
        return ""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def _serialize_session(s: GameSession) -> dict[str, Any]:
    return {
        "id": s.id,
        "game_slug": s.game_slug,
        "domain": s.domain,
        "difficulty": s.difficulty,
        "score": round(float(s.score), 1),
        "accuracy": round(float(s.accuracy), 1),
        "avg_response_time_ms": round(float(s.avg_response_time_ms), 1),
        "correct_count": s.correct_count,
        "incorrect_count": s.incorrect_count,
        "completion_time_ms": s.completion_time_ms,
        "consistency_score": round(float(s.consistency_score or 0.0), 1),
        "played_at": _iso_utc(s.played_at),
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "version": settings.APP_VERSION}


# --- Authentication ---

@app.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    clean_username = payload.username.strip()
    clean_full_name = payload.full_name.strip()
    if not clean_full_name or not clean_username:
        raise HTTPException(status_code=400, detail="Please enter all required details.")
    if db.query(User).filter(func.lower(User.email) == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Account already exists. Please sign in.")
    if db.query(User).filter(func.lower(User.username) == clean_username.lower()).first():
        raise HTTPException(status_code=400, detail="Username is already taken. Please choose another.")

    user = User(
        email=payload.email.lower(),
        username=clean_username,
        hashed_password=hash_password(payload.password),
        full_name=clean_full_name,
        avatar_url="",
        token_version=1,
        age_group=payload.age_group,
        consent_given=payload.consent_given,
        consent_timestamp=datetime.now(timezone.utc) if payload.consent_given else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.username, user.token_version)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    raw_ident = payload.username_or_email.strip()
    ident_lower = raw_ident.lower()
    if not ident_lower or not payload.password:
        raise HTTPException(status_code=400, detail="Please enter all required details.")

    user = (
        db.query(User)
        .filter((func.lower(User.email) == ident_lower) | (func.lower(User.username) == ident_lower))
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="Account not found. Please create an account.")
    if not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email/username or password.")
    token = create_access_token(user.id, user.username, getattr(user, "token_version", 1))
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@app.post("/api/auth/logout")
def logout_session(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.token_version = int(getattr(user, "token_version", 1)) + 1
    db.commit()
    return {"logged_out": True}


@app.post("/api/auth/change-password", response_model=TokenResponse)
def change_password(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="Please choose a different new password.")

    user.hashed_password = hash_password(payload.new_password)
    user.token_version = int(getattr(user, "token_version", 1)) + 1
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.username, user.token_version)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


# --- Profile, Consent & Privacy ---

@app.patch("/api/profile", response_model=UserOut)
def update_profile(
    payload: UserProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.username is not None:
        clean_username = payload.username.strip()
        existing = (
            db.query(User)
            .filter(func.lower(User.username) == clean_username.lower(), User.id != user.id)
            .first()
        )
        if existing:
            raise HTTPException(status_code=400, detail="This username is already taken.")
        user.username = clean_username
    if payload.avatar_url is not None:
        user.avatar_url = payload.avatar_url
    if payload.age_group is not None:
        user.age_group = payload.age_group
    if payload.consent_given is not None:
        user.consent_given = payload.consent_given
        user.consent_timestamp = datetime.now(timezone.utc) if payload.consent_given else None
    if payload.privacy_settings is not None:
        merged = dict(user.privacy_settings or {})
        merged.update(payload.privacy_settings)
        user.privacy_settings = merged
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@app.get("/api/profile/export")
def export_personal_data(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = db.query(GameSession).filter(GameSession.user_id == user.id).order_by(GameSession.played_at.desc()).all()
    iq_sessions = db.query(IQAssessmentSession).filter(IQAssessmentSession.user_id == user.id).all()
    cog_assessments = (
        db.query(CognitiveAssessmentSession)
        .filter(CognitiveAssessmentSession.user_id == user.id)
        .order_by(CognitiveAssessmentSession.completed_at.desc())
        .all()
    )
    reports = db.query(AIReport).filter(AIReport.user_id == user.id).order_by(AIReport.created_at.desc()).all()
    user_export = UserOut.model_validate(user).model_dump()
    user_export.pop("avatar_url", None)
    return {
        "user": user_export,
        "game_sessions": [
            {
                "game_slug": s.game_slug,
                "domain": s.domain,
                "difficulty": s.difficulty,
                "score": round(float(s.score), 1),
                "accuracy": round(float(s.accuracy), 1),
                "played_at": _iso_utc(s.played_at),
            }
            for s in sessions
        ],
        "cognitive_assessments": [
            {
                "age": c.age,
                "age_group": c.age_group,
                "assessment_name": c.assessment_name,
                "assessment_version": c.assessment_version,
                "cognitive_performance_score": c.cognitive_performance_score,
                "correct_answers": c.correct_answers,
                "total_questions": c.total_questions,
                "completed_at": _iso_utc(c.completed_at),
            }
            for c in cog_assessments
        ],
        "iq_assessment_sessions": [
            {
                "test_name": iq.test_name,
                "age_group": iq.age_group,
                "status": iq.status,
                "started_at": _iso_utc(iq.started_at),
            }
            for iq in iq_sessions
        ],
        "reports": [
            {"report_type": r.report_type, "summary": r.combined_summary, "created_at": _iso_utc(r.created_at)}
            for r in reports
        ],
    }


def _execute_delete_account(user: User, db: Session) -> dict[str, Any]:
    db.delete(user)
    db.commit()
    return {
        "deleted": True,
        "message": "Your account and all saved personal data have been permanently deleted.",
    }


@app.post("/api/profile/delete")
def delete_personal_data_verified(
    payload: DeleteAccountRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.confirm_text.strip().upper() != "DELETE":
        raise HTTPException(status_code=400, detail="Please type DELETE to confirm account deletion.")
    if not payload.password or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Password is incorrect. Account was not deleted.")
    return _execute_delete_account(user, db)


@app.delete("/api/profile/me")
def delete_personal_data(
    payload: DeleteAccountRequest | None = Body(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if isinstance(payload, DeleteAccountRequest):
        if payload.confirm_text.strip().upper() != "DELETE":
            raise HTTPException(status_code=400, detail="Please type DELETE to confirm account deletion.")
        if payload.password is not None and not verify_password(payload.password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Password is incorrect. Account was not deleted.")
    return _execute_delete_account(user, db)


# --- Brain Games ---

@app.get("/api/games")
def list_games(db: Session = Depends(get_db)):
    games = db.query(BrainGame).all()
    return [
        {"slug": g.slug, "name": g.name, "domain": g.domain, "description": g.description}
        for g in games
    ]


@app.post("/api/games/sessions", status_code=status.HTTP_201_CREATED)
def create_game_session(
    payload: GameSessionCreate,
    user: User = Depends(require_consent),
    db: Session = Depends(get_db),
):
    if payload.client_session_key:
        existing = (
            db.query(GameSession)
            .filter(
                GameSession.user_id == user.id,
                GameSession.client_session_key == payload.client_session_key,
            )
            .first()
        )
        if existing:
            all_sessions = db.query(GameSession).filter(GameSession.user_id == user.id).all()
            df = sessions_to_dataframe(all_sessions)
            return {
                "session": _serialize_session(existing),
                "adaptive_next": recommend_adaptive_difficulty(df, payload.game_slug),
                "xp_earned": 0,
                "newly_unlocked_achievements": [],
                "completed_challenges": [],
                "duplicate": True,
            }

    domain = GAME_DOMAIN_MAP.get(payload.game_slug, "Logical Reasoning")
    session = GameSession(
        user_id=user.id,
        game_slug=payload.game_slug,
        domain=domain,
        difficulty=payload.difficulty,
        score=payload.score,
        accuracy=payload.accuracy,
        avg_response_time_ms=payload.avg_response_time_ms,
        correct_count=payload.correct_count,
        incorrect_count=payload.incorrect_count,
        completion_time_ms=payload.completion_time_ms,
        consistency_score=payload.consistency_score,
        client_session_key=payload.client_session_key,
        metadata_json=payload.metadata_json,
    )
    db.add(session)
    db.flush()

    for t in payload.trials:
        db.add(
            GameResponse(
                session_id=session.id,
                trial_index=t.trial_index,
                stimulus=t.stimulus,
                user_answer=t.user_answer,
                expected_answer=t.expected_answer,
                is_correct=t.is_correct,
                response_time_ms=t.response_time_ms,
            )
        )

    # Update CognitivePerformance & ProgressHistory
    all_sessions = db.query(GameSession).filter(GameSession.user_id == user.id).all()
    df = sessions_to_dataframe(all_sessions)
    domain_summary = compute_domain_summary(df)
    d_info = domain_summary.get(domain)
    if d_info and d_info["measured"]:
        perf = (
            db.query(CognitivePerformance)
            .filter(CognitivePerformance.user_id == user.id, CognitivePerformance.domain == domain)
            .first()
        )
        if not perf:
            perf = CognitivePerformance(
                user_id=user.id,
                domain=domain,
                score=d_info["score"],
                accuracy_avg=d_info["accuracy_avg"],
                avg_rt_ms=d_info["avg_rt_ms"],
                consistency_avg=d_info["consistency_avg"],
                sessions_count=d_info["sessions_count"],
                trend_delta=d_info["trend_delta"],
            )
            db.add(perf)
        else:
            perf.score = d_info["score"]
            perf.accuracy_avg = d_info["accuracy_avg"]
            perf.avg_rt_ms = d_info["avg_rt_ms"]
            perf.consistency_avg = d_info["consistency_avg"]
            perf.sessions_count = d_info["sessions_count"]
            perf.trend_delta = d_info["trend_delta"]
            perf.updated_at = datetime.now(timezone.utc)

        db.add(
            ProgressHistory(
                user_id=user.id,
                domain=domain,
                score=d_info["score"],
                accuracy=payload.accuracy,
                avg_rt_ms=payload.avg_response_time_ms,
                sessions_count=d_info["sessions_count"],
            )
        )

    db.commit()
    db.refresh(session)
    rewards = process_game_rewards(db, user, session)
    adaptive = recommend_adaptive_difficulty(df, payload.game_slug)
    return {
        "session": _serialize_session(session),
        "adaptive_next": adaptive,
        **rewards,
    }


@app.get("/api/progress/summary")
def get_progress_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_progress_summary(db, user)


@app.get("/api/games/sessions")
def list_game_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = (
        db.query(GameSession)
        .filter(GameSession.user_id == user.id)
        .order_by(GameSession.played_at.desc(), GameSession.id.desc())
        .limit(100)
        .all()
    )
    return {"sessions": [_serialize_session(s) for s in sessions]}


@app.get("/api/games/adaptive-difficulty/{game_slug}")
def get_adaptive_difficulty(
    game_slug: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = db.query(GameSession).filter(GameSession.user_id == user.id).all()
    df = sessions_to_dataframe(sessions)
    return recommend_adaptive_difficulty(df, game_slug)


# --- Authorized IQ Assessment ---

@app.get("/api/iq/status")
def get_iq_status(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _iq_status_payload(db, user)


@app.get("/api/iq/assessments")
def list_iq_assessments(age_group: str | None = None, db: Session = Depends(get_db)):
    q = db.query(AssessmentCatalog)
    if age_group:
        q = q.filter(AssessmentCatalog.age_group == age_group)
    items = q.all()
    return {
        "available": bool(settings.AUTHORIZED_IQ_PROVIDER and settings.AUTHORIZED_IQ_API_KEY),
        "assessments": [
            {
                "code": a.code,
                "name": a.name,
                "version": a.version,
                "age_group": a.age_group,
                "is_authorized": bool(settings.AUTHORIZED_IQ_PROVIDER and settings.AUTHORIZED_IQ_API_KEY),
                "provider": a.provider,
                "description": a.description,
            }
            for a in items
        ],
    }


@app.post("/api/iq/start")
def start_iq_assessment(
    payload: IQStartRequest,
    user: User = Depends(require_consent),
    db: Session = Depends(get_db),
):
    is_configured = bool(settings.AUTHORIZED_IQ_PROVIDER and settings.AUTHORIZED_IQ_API_KEY)
    catalog = db.query(AssessmentCatalog).filter(AssessmentCatalog.code == payload.assessment_code).first()
    if not catalog:
        raise HTTPException(status_code=404, detail="Assessment code not found.")

    if not is_configured:
        return {
            "started": False,
            "status_label": "Official IQ Assessment Not Available",
            "message": (
                "Official IQ Assessment Not Available. An authorized, licensed standardized IQ provider "
                "must be configured before administering or scoring an official IQ test."
            ),
        }

    session = IQAssessmentSession(
        user_id=user.id,
        assessment_code=catalog.code,
        test_name=catalog.name,
        test_version=catalog.version,
        age_group=payload.age_group,
        status="in_progress",
        is_authorized=True,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"started": True, "session_id": session.id, "test_name": catalog.name}


@app.get("/api/iq/results")
def list_iq_results(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    results = (
        db.query(AuthorizedIQResult)
        .filter(AuthorizedIQResult.user_id == user.id, AuthorizedIQResult.is_valid_completed == True)
        .order_by(AuthorizedIQResult.assessment_date.desc())
        .all()
    )
    return {
        "iq_status": _iq_status_payload(db, user),
        "results": [
            {
                "id": r.id,
                "test_name": r.test_name,
                "test_version": r.test_version,
                "assessment_date": r.assessment_date.isoformat(),
                "age_group": r.age_group,
                "iq_score": r.iq_score,
                "confidence_interval": r.confidence_interval,
                "norm_group": r.norm_group,
                "explanation": r.explanation,
            }
            for r in results
        ],
    }


# --- NeuroTrace Structured Cognitive Assessment (8 Domains, Separate from Official IQ) ---

def _serialize_cognitive_assessment(c: CognitiveAssessmentSession) -> dict[str, Any]:
    return {
        "id": c.id,
        "age": c.age,
        "age_group": c.age_group,
        "parental_consent_given": c.parental_consent_given,
        "assessment_name": c.assessment_name,
        "assessment_version": c.assessment_version,
        "difficulty_profile": c.difficulty_profile,
        "completed_at": _iso_utc(c.completed_at),
        "summary": {
            "total_questions": c.total_questions,
            "correct_answers": c.correct_answers,
            "incorrect_answers": c.incorrect_answers,
            "unanswered_questions": c.unanswered_questions,
            "accuracy_pct": round((c.correct_answers / max(c.total_questions, 1)) * 100.0, 1),
            "total_time_ms": c.total_time_ms,
            "avg_response_time_ms": c.avg_response_time_ms,
            "consistency_score": c.consistency_score,
            "cognitive_performance_score": c.cognitive_performance_score,
        },
        "domain_scores": c.domain_scores_json or {},
        "strengths": c.strengths_json or [],
        "practice_areas": c.practice_areas_json or [],
        "recommendations": c.recommendations_json or [],
        "ai_insights": c.ai_insights_json or {},
    }


@app.post("/api/cognitive-assessment/submit", status_code=status.HTTP_201_CREATED)
def submit_cognitive_assessment(
    payload: CognitiveAssessmentSubmit,
    user: User = Depends(require_consent),
    db: Session = Depends(get_db),
):
    if payload.age < 18 and not payload.parental_consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Parental or legal guardian consent is required for participants under 18.",
        )

    if payload.client_session_key:
        existing = (
            db.query(CognitiveAssessmentSession)
            .filter(
                CognitiveAssessmentSession.user_id == user.id,
                CognitiveAssessmentSession.client_session_key == payload.client_session_key,
            )
            .first()
        )
        if existing:
            rep = _serialize_cognitive_assessment(existing)
            rep["iq_status"] = _iq_status_payload(db, user)
            rep["duplicate"] = True
            return rep

    previous_sessions = (
        db.query(CognitiveAssessmentSession)
        .filter(CognitiveAssessmentSession.user_id == user.id)
        .order_by(CognitiveAssessmentSession.completed_at.asc())
        .all()
    )

    scored = score_cognitive_assessment(
        items=[item.model_dump() for item in payload.items],
        age_group=payload.age_group,
        total_time_ms=payload.total_time_ms,
        previous_sessions=previous_sessions,
    )
    summary = scored["summary"]

    session = CognitiveAssessmentSession(
        user_id=user.id,
        age=payload.age,
        age_group=payload.age_group,
        parental_consent_given=payload.parental_consent_given,
        difficulty_profile=payload.difficulty_profile,
        total_questions=summary["total_questions"],
        correct_answers=summary["correct_answers"],
        incorrect_answers=summary["incorrect_answers"],
        unanswered_questions=summary["unanswered_questions"],
        total_time_ms=summary["total_time_ms"],
        avg_response_time_ms=summary["avg_response_time_ms"],
        consistency_score=summary["consistency_score"],
        cognitive_performance_score=summary["cognitive_performance_score"],
        domain_scores_json=scored["domain_scores"],
        strengths_json=scored["strengths"],
        practice_areas_json=scored["practice_areas"],
        recommendations_json=scored["recommendations"],
        ai_insights_json=scored["ai_insights"],
        client_session_key=payload.client_session_key,
    )
    db.add(session)
    db.flush()

    for item in scored["scored_items"]:
        db.add(
            CognitiveAssessmentItemResponse(
                session_id=session.id,
                question_id=item["question_id"],
                domain=item["domain"],
                difficulty=item["difficulty"],
                question_type=item["question_type"],
                user_answer=item["user_answer"],
                expected_answer=item["expected_answer"],
                is_correct=item["is_correct"],
                is_unanswered=item["is_unanswered"],
                response_time_ms=item["response_time_ms"],
            )
        )

    db.commit()
    db.refresh(session)
    report = _serialize_cognitive_assessment(session)
    report["summary"]["scoring_rules"] = summary["scoring_rules"]
    report["iq_status"] = _iq_status_payload(db, user)
    return report


@app.get("/api/cognitive-assessment/history")
def list_cognitive_assessment_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(CognitiveAssessmentSession)
        .filter(CognitiveAssessmentSession.user_id == user.id)
        .order_by(CognitiveAssessmentSession.completed_at.desc(), CognitiveAssessmentSession.id.desc())
        .limit(50)
        .all()
    )
    return {"assessments": [_serialize_cognitive_assessment(s) for s in sessions]}


@app.get("/api/cognitive-assessment/validation-status")
def get_cognitive_assessment_validation_status(db: Session = Depends(get_db)):
    return compute_validation_status(db)


# --- Cognitive Analysis, ML, Deep Learning & Combined Report ---

@app.get("/api/analysis/summary")
def get_analysis_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = db.query(GameSession).filter(GameSession.user_id == user.id).order_by(GameSession.played_at.asc()).all()
    df = sessions_to_dataframe(sessions)
    domains = compute_domain_summary(df)
    ml_res = run_ml_analysis(df)
    dl_res = run_deep_learning_analysis(df)
    iq_status = _iq_status_payload(db, user)
    coach = build_coach_overview(domains, ml_res, iq_status, len(sessions))

    return {
        "total_games_completed": len(sessions),
        "domains": domains,
        "ml_analysis": ml_res,
        "deep_learning": dl_res,
        "iq_assessment": iq_status,
        "combined_report": {
            "iq_section": iq_status,
            "brain_games_section": domains,
            "strengths": coach["strengths"],
            "practice_areas": coach["practice_areas"],
            "recommendations": ml_res.get("recommendations", []),
            "methodology_note": (
                "Standardized IQ results and Brain Games performance indicators are presented separately "
                "and are never averaged together."
            ),
        },
        "progress_timeline": [
            {
                "index": idx + 1,
                "played_at": s.played_at.isoformat(),
                "game_slug": s.game_slug,
                "domain": s.domain,
                "score": round(float(s.score), 1),
                "accuracy": round(float(s.accuracy), 1),
                "avg_rt_ms": round(float(s.avg_response_time_ms), 1),
            }
            for idx, s in enumerate(sessions)
        ],
    }


@app.post("/api/analysis/combined-report/save")
def save_combined_report(user: User = Depends(require_consent), db: Session = Depends(get_db)):
    summary = get_analysis_summary(user=user, db=db)
    report = AIReport(
        user_id=user.id,
        report_type="combined_cognitive",
        iq_section_json=summary["iq_assessment"],
        games_section_json=summary["domains"],
        combined_summary=summary["combined_report"]["methodology_note"],
        strengths_json=summary["combined_report"]["strengths"],
        practice_areas_json=summary["combined_report"]["practice_areas"],
        recommendations_json=summary["combined_report"]["recommendations"],
    )
    db.add(report)

    # Persist latest ML prediction & recommendations if ready
    ml_res = summary["ml_analysis"]
    if ml_res.get("status") == "ready":
        db.add(
            MLPrediction(
                user_id=user.id,
                model_name="KMeans+LinearRegression+RF",
                cluster_label=(ml_res.get("clustering") or {}).get("latest_session_group"),
                predicted_difficulty=(ml_res.get("adaptive_difficulty") or {}).get("recommended_difficulty"),
                performance_trend=(ml_res.get("trend_analysis") or {}).get("trend"),
                metrics_json=ml_res,
                is_experimental=True,
            )
        )
    for rec in ml_res.get("recommendations", [])[:3]:
        db.add(
            TrainingRecommendation(
                user_id=user.id,
                game_slug=rec["game_slug"],
                recommended_difficulty=rec["recommended_difficulty"],
                reason=rec["reason"],
                priority=rec.get("priority", 1),
            )
        )

    db.commit()
    db.refresh(report)
    return {"saved": True, "report_id": report.id, "created_at": report.created_at.isoformat()}


@app.get("/api/coach/overview")
def coach_overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = db.query(GameSession).filter(GameSession.user_id == user.id).order_by(GameSession.played_at.desc()).all()
    df = sessions_to_dataframe(sessions)
    domains = compute_domain_summary(df)
    ml_res = run_ml_analysis(df)
    iq_status = _iq_status_payload(db, user)
    return build_coach_overview(domains, ml_res, iq_status, len(sessions))


@app.post("/api/coach/ask")
def coach_ask(
    payload: CoachQuestionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = db.query(GameSession).filter(GameSession.user_id == user.id).order_by(GameSession.played_at.desc()).all()
    df = sessions_to_dataframe(sessions)
    domains = compute_domain_summary(df)
    ml_res = run_ml_analysis(df)
    iq_status = _iq_status_payload(db, user)
    recent = [_serialize_session(s) for s in sessions[:5]]
    answer = answer_coach_question(payload.question, domains, ml_res, iq_status, len(sessions), recent)
    return {"answer": answer}


@app.get("/api/dashboard/summary")
def dashboard_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = (
        db.query(GameSession)
        .filter(GameSession.user_id == user.id)
        .order_by(GameSession.played_at.desc(), GameSession.id.desc())
        .all()
    )
    iq_sessions_count = db.query(IQAssessmentSession).filter(IQAssessmentSession.user_id == user.id).count()
    df = sessions_to_dataframe(sessions)
    domains = compute_domain_summary(df)
    ml_res = run_ml_analysis(df)
    iq_status = _iq_status_payload(db, user)

    return {
        "total_games_completed": len(sessions),
        "total_assessment_sessions": iq_sessions_count,
        "recent_game_results": [_serialize_session(s) for s in sessions[:6]],
        "domains": domains,
        "iq_status": iq_status,
        "recommendations": ml_res.get("recommendations", []),
        "progress_over_time": [
            {
                "date": _iso_utc(s.played_at),
                "game_slug": s.game_slug,
                "score": round(float(s.score), 1),
                "accuracy": round(float(s.accuracy), 1),
            }
            for s in reversed(sessions[:15])
        ],
    }
