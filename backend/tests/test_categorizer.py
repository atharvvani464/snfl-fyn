import importlib.util
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[2] / "snowflake" / "snowpark" / "udf_categorize.py"
_spec = importlib.util.spec_from_file_location("udf_categorize", MODULE_PATH)
udf_categorize = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(udf_categorize)
classify_transaction_keyword = udf_categorize.classify_transaction_keyword


def test_known_merchants_map_to_expected_categories():
    cases = {
        "Whole Foods grocery": "Food",
        "City electric utility": "Utilities",
        "AMC movie tickets": "Entertainment",
        "Monthly mortgage payment": "Housing",
        "Fidelity brokerage dividend": "Investment",
        "Payroll deposit": "Salary",
        "Amazon.com order": "Shopping",
        "Delta flight booking": "Travel",
    }
    for merchant, expected in cases.items():
        assert classify_transaction_keyword(merchant) == expected


def test_unknown_merchant_is_unassigned():
    assert classify_transaction_keyword("Totally unrelated merchant xyz") == "UNASSIGNED"
