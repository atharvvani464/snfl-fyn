from functools import lru_cache

from snowflake.snowpark import Session

from src.core.config import settings


@lru_cache(maxsize=1)
def get_session() -> Session:
    connection_parameters = {
        "account": settings.snowflake_account,
        "user": settings.snowflake_user,
        "password": settings.snowflake_password,
        "role": settings.snowflake_role,
        "warehouse": settings.snowflake_warehouse,
        "database": settings.snowflake_database,
        "schema": settings.snowflake_schema,
    }
    return Session.builder.configs(connection_parameters).create()
