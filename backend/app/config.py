import os

class Settings:
    PROJECT_NAME: str = "EstateAI API"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./estate_ai.db")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-key-for-estate-ai-2026")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    OLLAMA_HOST: str = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "gemma2:2b")

settings = Settings()
