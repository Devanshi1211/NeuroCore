import os
from functools import lru_cache


class Settings:
    APP_NAME: str = "NeuroTrace AI Backend"
    APP_VERSION: str = "2.0.0"
    # Supports PostgreSQL (e.g. postgresql+psycopg2://user:pass@localhost:5432/neurotrace)
    # Defaults to local SQLite for zero-config local execution.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./neurotrace.db")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "neurotrace-dev-secret-change-in-production")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))
    # Authorized IQ test provider configuration (must be explicitly licensed & configured)
    AUTHORIZED_IQ_PROVIDER: str = os.getenv("AUTHORIZED_IQ_PROVIDER", "")
    AUTHORIZED_IQ_API_KEY: str = os.getenv("AUTHORIZED_IQ_API_KEY", "")
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173,https://devanshi-three.vercel.app,https://neurocore-frontend.onrender.com",
        ).split(",")
        if origin.strip()
    ]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
