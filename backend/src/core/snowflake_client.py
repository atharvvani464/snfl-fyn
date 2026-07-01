from functools import lru_cache
from typing import Iterator, TYPE_CHECKING

from src.core.config import settings

if TYPE_CHECKING:
    from snowflake.snowpark import Session


@lru_cache(maxsize=1)
def get_session():
    from snowflake.snowpark import Session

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


def close_session() -> None:
    session = get_session()
    try:
        session.close()
    finally:
        get_session.cache_clear()


def get_db_session() -> Iterator["Session"]:
    session = get_session()
    try:
        yield session
    finally:
        close_session()
