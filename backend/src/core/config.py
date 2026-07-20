from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    snowflake_account: str = ""
    snowflake_user: str = ""
    snowflake_password: str = ""
    snowflake_role: str = "FINLAKE_ENGINEER"
    snowflake_warehouse: str = "FINLAKE_COMPUTE_WH"
    snowflake_database: str = "FINLAKE_DB"
    snowflake_schema: str = "OPERATIONAL"
    api_rate_limit_requests_per_minute: int = 180
    cors_allow_origins: str = "http://localhost:3000,http://127.0.0.1:3000"


settings = Settings()
