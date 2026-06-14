import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "Warehouse Management System"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./warehouse.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-this-secret-key-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    EXPIRING_SOON_DAYS: int = 30

    class Config:
        env_file = ".env"


settings = Settings()
