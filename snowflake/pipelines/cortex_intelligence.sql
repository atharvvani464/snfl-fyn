-- Cortex AI / Snowpark ML objects for FinLake AI.
-- Prerequisite: setup_workspace.sql and pipelines/dynamic_tables.sql must already
-- be applied (this file only creates Cortex/ML objects, no base tables).
--
-- Applied after the sign-convention fix in dynamic_tables.sql (positive amount =
-- income, negative = expense) -- FORECAST_NEXT_MONTH_BURN_RATE below trains on
-- MONTHLY_BUDGET_AGGREGATES.TOTAL_EXPENSES, which must already use that convention
-- or the forecast trend will run backwards.

USE ROLE FINLAKE_ENGINEER;
USE WAREHOUSE FINLAKE_COMPUTE_WH;
USE DATABASE FINLAKE_DB;

-- 1. Live LLM merchant classification via Snowflake Cortex.
-- Offline/local counterpart: snowflake/snowpark/udf_categorize.py::classify_transaction_keyword
-- (used by the FastAPI backend when Snowflake isn't configured). Keep the category
-- list in sync between the two if either changes.
CREATE OR REPLACE SECURE FUNCTION FINLAKE_DB.ANALYTICS.CLASSIFY_TRANSACTION_LLM(merchant VARCHAR)
RETURNS VARCHAR
LANGUAGE SQL
AS
$$
    SELECT TRIM(BOTH ' ' FROM TRIM(SNOWFLAKE.CORTEX.COMPLETE(
        'mixtral-8x7b',
        CONCAT(
            'Task: Classify this raw merchant ledger text into exactly one of these classes: ',
            '[Food, Utilities, Entertainment, Housing, Investment, Salary, Shopping, Travel]. ',
            'Return only the category name string, no punctuation or filler. Merchant Text: ',
            merchant
        )
    )))
$$;

-- 2. Batch reconciliation: backfills AI_CATEGORY for ledger rows the CDC task
-- landed with AI_CATEGORY = 'UNASSIGNED' (see pipelines/dynamic_tables.sql).
CREATE OR REPLACE PROCEDURE FINLAKE_DB.ANALYTICS.RECONCILE_AI_CATEGORIES()
RETURNS STRING
LANGUAGE SQL
EXECUTE AS CALLER
AS
$$
BEGIN
    UPDATE FINLAKE_DB.ANALYTICS.TRANSACTION_LEDGER
    SET
        ai_category = FINLAKE_DB.ANALYTICS.CLASSIFY_TRANSACTION_LLM(merchant_name),
        is_processed_by_ai = TRUE
    WHERE is_processed_by_ai = FALSE;

    RETURN 'SUCCESS: Reconciled categories for pending transactions.';
END;
$$;

-- 3. Next-month burn-rate forecast via Snowpark ML (snowflake-ml-python LinearRegression).
-- Offline/local counterpart: snowflake/snowpark/sp_forecast.py::forecast_local_ols and
-- backend/src/core/forecast.py (same closed-form OLS math, run in-process when
-- Snowflake isn't configured or this procedure call fails).
CREATE OR REPLACE PROCEDURE FINLAKE_DB.ANALYTICS.FORECAST_NEXT_MONTH_BURN_RATE()
RETURNS TABLE (predicted_value FLOAT)
LANGUAGE PYTHON
RUNTIME_VERSION = '3.11'
PACKAGES = ('snowflake-snowpark-python', 'snowflake-ml-python', 'pandas')
HANDLER = 'generate_forecast'
AS
$$
import snowflake.snowpark as snowpark
from snowflake.ml.modeling.linear_model import LinearRegression
import pandas as pd

def generate_forecast(session: snowpark.Session):
    # MONTHLY_BUDGET_AGGREGATES.TOTAL_EXPENSES uses the positive-expense
    # convention fixed in pipelines/dynamic_tables.sql.
    df = session.table("FINLAKE_DB.ANALYTICS.MONTHLY_BUDGET_AGGREGATES").to_pandas()

    if df.empty or len(df) < 2:
        return session.create_dataframe([[0.0]], schema=["predicted_value"])

    df = df.groupby("BUDGET_MONTH", as_index=False)["TOTAL_EXPENSES"].sum().sort_values("BUDGET_MONTH")
    df["MONTH_INDEX"] = range(len(df))

    X = df[["MONTH_INDEX"]]
    y = df["TOTAL_EXPENSES"]

    model = LinearRegression()
    model.fit(X, y)

    next_index = pd.DataFrame([[len(df)]], columns=["MONTH_INDEX"])
    predicted_series = model.predict(next_index)
    predicted_value = max(0.0, float(predicted_series[0]))

    return session.create_dataframe([[predicted_value]], schema=["predicted_value"])
$$;

-- 4. Semantic search over individual ledger line items.
-- Corrected vs. the original architecture spec, which pointed this at
-- MONTHLY_BUDGET_AGGREGATES (a category/month aggregate with no
-- TRANSACTION_ID or MERCHANT_NAME column). TRANSACTION_LEDGER is the
-- per-transaction table and is what a search-by-merchant service needs.
CREATE OR REPLACE CORTEX SEARCH SERVICE FINLAKE_DB.ANALYTICS.LEDGER_SEARCH_SERVICE
    ON merchant_name
    ATTRIBUTES ai_category, transaction_date
    WAREHOUSE = FINLAKE_COMPUTE_WH
    TARGET_LAG = '10 minutes'
AS
    SELECT
        transaction_id,
        merchant_name,
        ai_category,
        amount,
        transaction_date
    FROM FINLAKE_DB.ANALYTICS.TRANSACTION_LEDGER
    WHERE is_processed_by_ai = TRUE;

-- 5. Optional: zero-copy sandbox clone for testing categorization/forecast
-- changes against production-shaped data without touching FINLAKE_DB itself.
-- Not required for the app to run -- uncomment when doing hands-on Snowflake work.
-- CREATE OR REPLACE DATABASE FINLAKE_DB_SANDBOX CLONE FINLAKE_DB;
