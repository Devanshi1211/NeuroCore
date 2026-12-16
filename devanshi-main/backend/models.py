from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(150), default="")
    avatar_url = Column(Text, default="")
    token_version = Column(Integer, default=1, nullable=False)
    age_group = Column(String(50), default="Adult (18-64)")
    consent_given = Column(Boolean, default=False, nullable=False)
    consent_timestamp = Column(DateTime(timezone=True), nullable=True)
    privacy_settings = Column(
        JSON,
        default=lambda: {
            "store_game_history": True,
            "allow_ml_analysis": True,
            "allow_ai_coach": True,
        },
    )
    created_at = Column(DateTime(timezone=True), default=utcnow)

    iq_sessions = relationship("IQAssessmentSession", back_populates="user", cascade="all, delete-orphan")
    authorized_iq_results = relationship("AuthorizedIQResult", back_populates="user", cascade="all, delete-orphan")
    cognitive_assessments = relationship("CognitiveAssessmentSession", back_populates="user", cascade="all, delete-orphan")
    game_sessions = relationship("GameSession", back_populates="user", cascade="all, delete-orphan")
    cognitive_performances = relationship("CognitivePerformance", back_populates="user", cascade="all, delete-orphan")
    ml_predictions = relationship("MLPrediction", back_populates="user", cascade="all, delete-orphan")
    ai_reports = relationship("AIReport", back_populates="user", cascade="all, delete-orphan")
    recommendations = relationship("TrainingRecommendation", back_populates="user", cascade="all, delete-orphan")
    progress_history = relationship("ProgressHistory", back_populates="user", cascade="all, delete-orphan")
    xp_transactions = relationship("XPTransaction", back_populates="user", cascade="all, delete-orphan")
    achievements = relationship("UserAchievement", back_populates="user", cascade="all, delete-orphan")


# --- Standardized IQ Assessment Tables (Strictly Separate from Brain Games) ---

class AssessmentCatalog(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(80), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    version = Column(String(50), nullable=False)
    age_group = Column(String(50), nullable=False)
    is_authorized = Column(Boolean, default=False, nullable=False)
    provider = Column(String(120), default="Unconfigured")
    description = Column(Text, default="")


class IQAssessmentSession(Base):
    __tablename__ = "iq_assessment_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_code = Column(String(80), nullable=False)
    test_name = Column(String(200), nullable=False)
    test_version = Column(String(50), nullable=False)
    age_group = Column(String(50), nullable=False)
    status = Column(String(40), default="not_available")  # not_available | in_progress | completed
    is_authorized = Column(Boolean, default=False, nullable=False)
    started_at = Column(DateTime(timezone=True), default=utcnow)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="iq_sessions")
    responses = relationship("AssessmentResponse", back_populates="session", cascade="all, delete-orphan")
    result = relationship("AuthorizedIQResult", back_populates="session", uselist=False, cascade="all, delete-orphan")


class AssessmentResponse(Base):
    __tablename__ = "assessment_responses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("iq_assessment_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    item_key = Column(String(100), nullable=False)
    response_value = Column(String(255), nullable=False)
    response_time_ms = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    session = relationship("IQAssessmentSession", back_populates="responses")


class AuthorizedIQResult(Base):
    __tablename__ = "authorized_iq_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    session_id = Column(Integer, ForeignKey("iq_assessment_sessions.id", ondelete="CASCADE"), nullable=False, unique=True)
    test_name = Column(String(200), nullable=False)
    test_version = Column(String(50), nullable=False)
    assessment_date = Column(DateTime(timezone=True), default=utcnow)
    age_group = Column(String(50), nullable=False)
    is_valid_completed = Column(Boolean, default=False, nullable=False)
    iq_score = Column(Integer, nullable=True)  # Only populated when valid & authorized
    confidence_interval = Column(String(60), nullable=True)
    norm_group = Column(String(100), nullable=True)
    explanation = Column(Text, default="")

    user = relationship("User", back_populates="authorized_iq_results")
    session = relationship("IQAssessmentSession", back_populates="result")


# --- Brain Games & Cognitive Performance Tables ---

class BrainGame(Base):
    __tablename__ = "brain_games"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    domain = Column(String(80), nullable=False)
    description = Column(Text, default="")


class GameSession(Base):
    __tablename__ = "game_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_slug = Column(String(80), nullable=False, index=True)
    domain = Column(String(80), nullable=False, index=True)
    difficulty = Column(String(20), nullable=False)  # Easy | Medium | Hard
    score = Column(Float, nullable=False)
    accuracy = Column(Float, nullable=False)  # 0 - 100
    avg_response_time_ms = Column(Float, nullable=False)
    correct_count = Column(Integer, nullable=False)
    incorrect_count = Column(Integer, nullable=False)
    completion_time_ms = Column(Integer, nullable=False)
    consistency_score = Column(Float, default=0.0)  # 0 - 100
    client_session_key = Column(String(120), nullable=True, index=True)
    metadata_json = Column(JSON, default=dict)
    played_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="game_sessions")
    responses = relationship("GameResponse", back_populates="session", cascade="all, delete-orphan")


class GameResponse(Base):
    __tablename__ = "game_responses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("game_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    trial_index = Column(Integer, nullable=False)
    stimulus = Column(String(255), default="")
    user_answer = Column(String(255), default="")
    expected_answer = Column(String(255), default="")
    is_correct = Column(Boolean, nullable=False)
    response_time_ms = Column(Float, nullable=False)

    session = relationship("GameSession", back_populates="responses")


class CognitivePerformance(Base):
    __tablename__ = "cognitive_performance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    domain = Column(String(80), nullable=False, index=True)
    score = Column(Float, nullable=False)
    accuracy_avg = Column(Float, nullable=False)
    avg_rt_ms = Column(Float, nullable=False)
    consistency_avg = Column(Float, default=0.0)
    sessions_count = Column(Integer, default=0)
    trend_delta = Column(Float, default=0.0)
    updated_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="cognitive_performances")


class MLPrediction(Base):
    __tablename__ = "ml_predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    model_name = Column(String(100), nullable=False)
    cluster_label = Column(String(100), nullable=True)
    predicted_difficulty = Column(String(30), nullable=True)
    performance_trend = Column(String(60), nullable=True)
    metrics_json = Column(JSON, default=dict)
    is_experimental = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="ml_predictions")


class AIReport(Base):
    __tablename__ = "ai_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    report_type = Column(String(60), default="combined_cognitive")
    iq_section_json = Column(JSON, default=dict)
    games_section_json = Column(JSON, default=dict)
    combined_summary = Column(Text, default="")
    strengths_json = Column(JSON, default=list)
    practice_areas_json = Column(JSON, default=list)
    recommendations_json = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="ai_reports")


class TrainingRecommendation(Base):
    __tablename__ = "training_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_slug = Column(String(80), nullable=False)
    recommended_difficulty = Column(String(20), nullable=False)
    reason = Column(Text, nullable=False)
    priority = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="recommendations")


class ProgressHistory(Base):
    __tablename__ = "progress_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    recorded_at = Column(DateTime(timezone=True), default=utcnow, index=True)
    domain = Column(String(80), nullable=False)
    score = Column(Float, nullable=False)
    accuracy = Column(Float, nullable=False)
    avg_rt_ms = Column(Float, nullable=False)
    sessions_count = Column(Integer, default=1)

    user = relationship("User", back_populates="progress_history")


# --- NeuroTrace Structured Cognitive Assessment Tables (Separate from Official IQ) ---

class CognitiveAssessmentSession(Base):
    __tablename__ = "cognitive_assessment_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    age = Column(Integer, nullable=False)
    age_group = Column(String(50), nullable=False)
    parental_consent_given = Column(Boolean, default=False, nullable=False)
    assessment_name = Column(String(200), default="NeuroTrace Structured Cognitive Assessment")
    assessment_version = Column(String(50), default="2.0.0")
    difficulty_profile = Column(String(40), default="Adaptive")
    total_questions = Column(Integer, nullable=False)
    correct_answers = Column(Integer, nullable=False)
    incorrect_answers = Column(Integer, nullable=False)
    unanswered_questions = Column(Integer, nullable=False)
    total_time_ms = Column(Integer, nullable=False)
    avg_response_time_ms = Column(Float, nullable=False)
    consistency_score = Column(Float, nullable=False)
    cognitive_performance_score = Column(Float, nullable=False)  # Experimental 0-100 score, NEVER an IQ score
    domain_scores_json = Column(JSON, default=dict)
    strengths_json = Column(JSON, default=list)
    practice_areas_json = Column(JSON, default=list)
    recommendations_json = Column(JSON, default=list)
    ai_insights_json = Column(JSON, default=dict)
    client_session_key = Column(String(120), nullable=True, index=True)
    completed_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="cognitive_assessments")
    responses = relationship(
        "CognitiveAssessmentItemResponse",
        back_populates="session",
        cascade="all, delete-orphan",
    )


class CognitiveAssessmentItemResponse(Base):
    __tablename__ = "cognitive_assessment_item_responses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(
        Integer,
        ForeignKey("cognitive_assessment_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id = Column(String(100), nullable=False)
    domain = Column(String(80), nullable=False)
    difficulty = Column(String(20), nullable=False)
    question_type = Column(String(40), nullable=False)
    user_answer = Column(String(255), default="")
    expected_answer = Column(String(255), default="")
    is_correct = Column(Boolean, nullable=False)
    is_unanswered = Column(Boolean, default=False, nullable=False)
    response_time_ms = Column(Float, default=0.0)

    session = relationship("CognitiveAssessmentSession", back_populates="responses")


# --- Gamification: XP, Levels, Achievements & Streaks (Strictly Separate from Official IQ) ---

class XPTransaction(Base):
    __tablename__ = "xp_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    source_type = Column(String(40), nullable=False)  # game_session | daily_challenge
    source_id = Column(String(120), nullable=False)  # e.g. game_session.id or challenge_key:YYYY-MM-DD
    xp_amount = Column(Integer, nullable=False)
    reason = Column(String(200), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="xp_transactions")


class UserAchievement(Base):
    __tablename__ = "user_achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    badge_key = Column(String(80), nullable=False)
    title = Column(String(120), nullable=False)
    description = Column(String(255), default="")
    unlocked_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="achievements")
