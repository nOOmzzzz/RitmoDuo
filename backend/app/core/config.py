import os
from urllib.parse import quote_plus

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    environment: str = "development"
    database_url: str | None = None
    db_host: str | None = None
    db_port: int = 4000
    db_username: str | None = None
    db_password: str | None = None
    db_database: str = "test"
    db_ssl: bool | None = None
    jwt_secret: str = "ritmoduo-local-dev-secret-change-in-production"
    jwt_expire_days: int = 30
    cors_origins: str = (
        "http://localhost:3000,http://127.0.0.1:3000,https://ritmoduo.vercel.app"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_production(self) -> bool:
        return (
            os.getenv("VERCEL") == "1"
            or self.environment.strip().lower() == "production"
        )

    @property
    def effective_database_url(self) -> str:
        if self.database_url:
            return self.database_url.strip().strip("'\"")
        if self.db_host and self.db_username and self.db_password:
            user = quote_plus(self.db_username.strip().strip("'\""))
            pwd = quote_plus(self.db_password.strip().strip("'\""))
            host = self.db_host.strip().strip("'\"")
            db = self.db_database.strip().strip("'\"")
            return f"mysql+pymysql://{user}:{pwd}@{host}:{self.db_port}/{db}"
        return "mysql+pymysql://ritmoduo_user:ritmoduo_password@localhost:3306/ritmoduo"

    @property
    def use_tls(self) -> bool:
        if self.db_ssl is not None:
            return self.db_ssl
        url = self.effective_database_url.lower()
        return "tidbcloud.com" in url or "ssl=true" in url

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


settings = Settings()
