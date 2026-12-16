from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    username: str = Field(..., min_length=3, max_length=60)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=150)
    age_group: Literal["Child (6-12)", "Adolescent (13-17)", "Adult (18-64)", "Older Adult (65+)"] = "Adult (18-64)"
    consent_given: bool = False

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email address")
        return v.strip().lower()


class UserLogin(BaseModel):
    username_or_email: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    username: Optional[str] = Field(default=None, min_length=3, max_length=60)
    avatar_url: Optional[str] = Field(default=None, max_length=350000)
    age_group: Optional[Literal["Child (6-12)", "Adolescent (13-17)", "Adult (18-64)", "Older Adult (65+)"]] = None
    consent_given: Optional[bool] = None
    privacy_settings: Optional[dict[str, bool]] = None

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if len(cleaned) < 3 or not all(c.isalnum() or c in "_.-" for c in cleaned):
            raise ValueError("Username must be at least 3 characters using letters, numbers, '.', '-', or '_'.")
        return cleaned

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return v
        allowed_prefixes = (
            "data:image/jpeg;base64,",
            "data:image/png;base64,",
            "data:image/webp;base64,",
        )
        if not v.startswith(allowed_prefixes):
            raise ValueError("Profile picture must be a valid JPEG, PNG, or WebP image.")
        return v

    @field_validator("privacy_settings")
    @classmethod
    def validate_privacy_settings(cls, v: Optional[dict[str, bool]]) -> Optional[dict[str, bool]]:
        if v is None:
            return None
        allowed = {"store_game_history", "allow_ml_analysis", "allow_ai_coach"}
        return {k: bool(val) for k, val in v.items() if k in allowed}


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class DeleteAccountRequest(BaseModel):
    confirm_text: str = Field(..., min_length=1, max_length=20)
    password: Optional[str] = Field(default=None, max_length=128)


class UserOut(BaseModel):
    email: str
    username: str
    full_name: str
    avatar_url: str = ""
    age_group: str
    consent_given: bool
    consent_timestamp: Optional[datetime] = None
    privacy_settings: dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class GameTrialInput(BaseModel):
    trial_index: int = Field(..., ge=0)
    stimulus: str = Field(default="", max_length=255)
    user_answer: str = Field(default="", max_length=255)
    expected_answer: str = Field(default="", max_length=255)
    is_correct: bool
    response_time_ms: float = Field(..., ge=0, le=300000)


class GameSessionCreate(BaseModel):
    game_slug: Literal[
        "memory-matrix",
        "stroop-test",
        "reaction-speed",
        "pattern-detective",
        "working-memory",
        "spatial-rotation",
        "number-challenge",
        "logic-maze",
    ]
    difficulty: Literal["Easy", "Medium", "Hard"]
    score: float = Field(..., ge=0, le=10000)
    accuracy: float = Field(..., ge=0, le=100)
    avg_response_time_ms: float = Field(..., ge=0, le=300000)
    correct_count: int = Field(..., ge=0)
    incorrect_count: int = Field(..., ge=0)
    completion_time_ms: int = Field(..., ge=0)
    consistency_score: float = Field(default=0.0, ge=0, le=100)
    client_session_key: Optional[str] = Field(default=None, max_length=120)
    metadata_json: dict[str, Any] = Field(default_factory=dict)
    trials: list[GameTrialInput] = Field(default_factory=list)


class IQStartRequest(BaseModel):
    age_group: Literal["Child (6-12)", "Adolescent (13-17)", "Adult (18-64)", "Older Adult (65+)"]
    assessment_code: str = Field(..., min_length=2, max_length=80)


class CoachQuestionRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=600)


class CognitiveAssessmentItemInput(BaseModel):
    question_id: str = Field(..., min_length=1, max_length=100)
    domain: Literal[
        "Logical Reasoning",
        "Abstract Reasoning",
        "Pattern Recognition",
        "Verbal Reasoning",
        "Numerical Reasoning",
        "Spatial Reasoning",
        "Working Memory",
        "Processing Speed",
    ]
    difficulty: Literal["Easy", "Medium", "Hard"]
    question_type: str = Field(..., min_length=2, max_length=40)
    user_answer: str = Field(default="", max_length=255)
    expected_answer: str = Field(..., min_length=1, max_length=255)
    is_unanswered: bool = False
    response_time_ms: float = Field(default=0.0, ge=0, le=600000)


class CognitiveAssessmentSubmit(BaseModel):
    age: int = Field(..., ge=6, le=120)
    age_group: Literal["Child (6-12)", "Adolescent (13-17)", "Adult (18-64)", "Older Adult (65+)"]
    parental_consent_given: bool = False
    difficulty_profile: str = Field(default="Age-Tailored", max_length=40)
    client_session_key: Optional[str] = Field(default=None, max_length=120)
    total_time_ms: int = Field(..., ge=0)
    items: list[CognitiveAssessmentItemInput] = Field(..., min_length=1, max_length=100)

